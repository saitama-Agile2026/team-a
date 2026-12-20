"use client";

import { useRouter } from "next/navigation";
import { type ComponentProps, type ReactNode, useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type Props = {
  /** ボタンの表示 */
  label: ReactNode;
  /** 読み上げ用のボタン名。ボタンの文言だけでは対象が分からないときに付ける */
  ariaLabel?: string;
  /** 確認ダイアログのタイトルと説明 */
  title: string;
  description: ReactNode;
  /** 実行ボタンの文言 */
  confirmLabel: string;
  /** 実行するAPI（管理者API）。失敗したときの `error` をダイアログ内に表示する */
  request: { url: string; method: "PATCH" | "DELETE"; body?: unknown };
  /** 成功後の遷移先。省略するとその場で再読み込みする */
  redirectTo?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  className?: string;
};

/**
 * 取り消せない操作（削除・無効化など）の前に確認ダイアログを挟むボタン。
 * 確認後にAPIを呼び、成功したら再読み込み（または遷移）する。
 */
export function ConfirmActionButton({
  label,
  ariaLabel,
  title,
  description,
  confirmLabel,
  request,
  redirectTo,
  variant = "outline",
  size = "default",
  className,
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setPending(true);
    setError("");
    try {
      const response = await fetch(request.url, {
        method: request.method,
        headers:
          request.body === undefined
            ? undefined
            : { "Content-Type": "application/json" },
        body:
          request.body === undefined ? undefined : JSON.stringify(request.body),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(
          data?.error ?? "操作に失敗しました。時間をおいて再度お試しください",
        );
        setPending(false);
        return;
      }
      setOpen(false);
      setPending(false);
      if (redirectTo) router.push(redirectTo);
      else router.refresh();
    } catch {
      setError("通信に失敗しました。時間をおいて再度お試しください");
      setPending(false);
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        // 実行中は閉じさせない（二重実行・状態のずれを防ぐ）
        if (pending) return;
        setOpen(next);
        if (!next) setError("");
      }}
    >
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant={variant}
          size={size}
          className={className}
          aria-label={ariaLabel}
        >
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>{description}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>キャンセル</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={run}
          >
            {pending ? "処理しています…" : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
