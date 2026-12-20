"use client";

import { CircleAlert, CircleCheck, Info } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState } from "react";
import { FormField } from "@/components/form-field";
import { FormSelect } from "@/components/form-select";
import { FormTextarea } from "@/components/form-textarea";
import { ItemImagePicker } from "@/components/item-image-picker";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { type FieldErrors, toFieldErrors } from "@/lib/validation/auth";
import { createItemSchema, ITEM_CONDITIONS } from "@/lib/validation/items";
import { createOfferSchema } from "@/lib/validation/offers";

const longFields = [
  {
    name: "description",
    label: "説明（状態の補足も記入）",
    max: 5000,
    required: true,
  },
  {
    name: "wantedText",
    label: "交換で欲しい物（任意）",
    max: 2000,
    required: false,
  },
  {
    name: "pickupNote",
    label: "受け渡し希望の場所・時間帯（任意）",
    max: 1000,
    required: false,
  },
] as const;

export function ItemForm({ offerItemId }: { offerItemId?: number }) {
  const router = useRouter();
  const submitting = useRef(false);
  const [images, setImages] = useState<File[]>([]);
  const [preparing, setPreparing] = useState(false);
  const uploaded = useRef<{ files: File[]; keys: string[] } | null>(null);
  const [sent, setSent] = useState(false);
  const schema = offerItemId ? createOfferSchema : createItemSchema;
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || preparing) return;
    const parsed = schema.safeParse(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    setError("");
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    submitting.current = true;
    setPending(true);
    try {
      let imageKeys: string[] = [];
      if (images.length > 0) {
        if (uploaded.current?.files === images) {
          imageKeys = uploaded.current.keys;
        } else {
          const form = new FormData();
          for (const image of images) form.append("files", image);
          const upload = await fetch("/api/upload", {
            method: "POST",
            body: form,
          });
          const result = await upload.json();
          if (!upload.ok) {
            setError(result.error ?? "画像の保存に失敗しました");
            return;
          }
          imageKeys = result.images.map((image: { key: string }) => image.key);
          uploaded.current = { files: images, keys: imageKeys };
        }
      }
      const response = await fetch(
        offerItemId ? `/api/items/${offerItemId}/offers` : "/api/items",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...parsed.data, imageKeys }),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        setErrors(result.fieldErrors ?? {});
        if (result.fieldErrors?.imageKeys) uploaded.current = null;
        setError(
          result.error ??
            (offerItemId ? "要望の送信に失敗しました" : "出品に失敗しました"),
        );
        return;
      }
      if (offerItemId) {
        setSent(true);
        return;
      }
      router.push(`/items/${result.id}`);
      router.refresh();
    } catch {
      setError(
        offerItemId
          ? "通信に失敗しました。同じ内容で再送信すると、送信済みの場合はその要望が返されます。"
          : "通信に失敗しました。送信済みの可能性もあるため、一覧を確認してから再度お試しください。",
      );
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  if (sent)
    return (
      <Card className="gap-4 py-6">
        <CardContent className="flex flex-col items-center gap-4 text-center">
          <CircleCheck className="size-12 text-success" aria-hidden="true" />
          <output className="block font-bold">
            交換の要望を送信しました。出品者の確認をお待ちください。
          </output>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button asChild variant="outline">
              <Link href={`/items/${offerItemId}`}>出品詳細に戻る</Link>
            </Button>
            <Button asChild>
              <Link href="/mypage/activity/sent">送った要望を確認</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );

  return (
    <form onSubmit={submit} noValidate>
      <Card className="gap-0 py-0">
        <CardContent className="p-4 sm:p-6">
          <fieldset disabled={pending} className="min-w-0 space-y-6">
            <legend className="mb-5 text-lg font-bold">
              {offerItemId ? "差し出す物の情報" : "出品する物の情報"}
            </legend>
            <ItemImagePicker
              files={images}
              disabled={pending}
              onChange={setImages}
              onBusyChange={setPreparing}
            />
            {errors.imageKeys ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {errors.imageKeys}
              </p>
            ) : null}
            <FormField
              name="title"
              label={offerItemId ? "差し出す物のタイトル" : "タイトル"}
              maxLength={100}
              required
              error={errors.title}
            />
            <div className="grid gap-6 sm:grid-cols-2">
              <FormField
                name="category"
                label="カテゴリ"
                placeholder="教科書、機材、日用品など"
                maxLength={50}
                required
                error={errors.category}
              />
              <FormSelect
                name="condition"
                label="商品の状態"
                required
                defaultValue=""
                error={errors.condition}
              >
                <option value="" disabled>
                  選んでください
                </option>
                {ITEM_CONDITIONS.map((condition) => (
                  <option key={condition} value={condition}>
                    {condition}
                  </option>
                ))}
              </FormSelect>
            </div>
            {longFields
              .filter((field) => !offerItemId || field.name === "description")
              .map((field) => (
                <FormTextarea
                  key={field.name}
                  name={field.name}
                  label={field.label}
                  maxLength={field.max}
                  required={field.required}
                  error={errors[field.name]}
                />
              ))}
            {offerItemId ? (
              <FormTextarea
                name="message"
                label="出品者へのメッセージ"
                required
                maxLength={2000}
                error={errors.message}
              />
            ) : (
              <FormField
                name="wantedCategory"
                label="欲しい物のカテゴリ（任意）"
                maxLength={50}
                error={errors.wantedCategory}
              />
            )}
            <Alert className="border-accent-foreground/20 bg-accent">
              <Info aria-hidden="true" />
              <AlertDescription className="text-foreground">
                現金・金券・危険物・お酒・タバコ・偽物などは
                {offerItemId ? "交換に出せません" : "出品できません"}。
                {/* 入力中の内容を失わないよう別タブで開く */}
                <Link
                  href="/guidelines"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-accent-foreground underline underline-offset-4"
                >
                  取引禁止物ガイドライン
                  <span className="sr-only">（新しいタブで開きます）</span>
                </Link>
                を確認してください。
              </AlertDescription>
            </Alert>
            {error ? (
              <Alert variant="destructive" className="border-destructive/30">
                <CircleAlert aria-hidden="true" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
            <Button
              type="submit"
              size="lg"
              disabled={preparing || pending}
              className="w-full"
            >
              {preparing
                ? "画像を圧縮しています…"
                : pending
                  ? "画像と入力内容を送信しています…"
                  : offerItemId
                    ? "交換の要望を送信する"
                    : "出品を公開する"}
            </Button>
          </fieldset>
        </CardContent>
      </Card>
    </form>
  );
}
