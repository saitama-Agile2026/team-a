import { ArrowLeftRight, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { ITEM_STATUS_LABELS } from "@/components/item-card";
import { BackLink, PageContainer } from "@/components/page-container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/authz";
import { listItemComments } from "@/lib/comments";
import { getItem, getItemImages } from "@/lib/items";
import { listReceivedOffers } from "@/lib/received-offers";
import { offerUnavailableReason } from "@/lib/validation/offers";
import { ItemComments } from "./comments";
import { ItemGallery } from "./item-gallery";
import { ReceivedOffers } from "./received-offers";

export const metadata: Metadata = { title: "出品の詳細" };

type Props = { params: Promise<{ id: string }> };

export default function ItemPage(props: Props) {
  return (
    <PageContainer className="pb-28 lg:pb-8">
      <BackLink href="/items">出品一覧</BackLink>
      <Suspense fallback={<DetailSkeleton />}>
        <ItemDetail {...props} />
      </Suspense>
    </PageContainer>
  );
}

function DetailSkeleton() {
  return (
    <output
      aria-label="出品を読み込んでいます"
      className="grid gap-6 lg:grid-cols-2 lg:gap-10"
    >
      <Skeleton className="aspect-square w-full rounded-2xl" />
      <div className="space-y-4">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-9 w-4/5" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-12 w-full" />
      </div>
    </output>
  );
}

async function ItemDetail({ params }: Props) {
  const user = await requireUser();
  const { id: value } = await params;
  if (!/^[1-9]\d*$/.test(value)) notFound();
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id > 2147483647) notFound();
  const item = await getItem(id);
  if (!item) notFound();
  const expired = item.expiresAt && item.expiresAt <= new Date();
  if ((item.status === "closed" || expired) && item.ownerId !== user.id)
    notFound();
  const images = await getItemImages(id);
  const isOwner = item.ownerId === user.id;
  const [received, commentList] = await Promise.all([
    isOwner ? listReceivedOffers(id, user.id) : Promise.resolve(null),
    item.status === "open" ? listItemComments(id) : Promise.resolve(null),
  ]);
  const canOffer = !offerUnavailableReason(item, user.id);
  const details = [
    ["欲しい物のカテゴリ", item.wantedCategory || "指定なし"],
    ["交換で欲しい物", item.wantedText || "指定なし"],
    ["受け渡し希望", item.pickupNote || "相談して決定"],
  ] as const;

  return (
    <article className="space-y-10">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
        <ItemGallery title={item.title} images={images} />

        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={
                item.status === "open" && !expired ? "default" : "secondary"
              }
            >
              {expired ? "公開終了" : ITEM_STATUS_LABELS[item.status]}
            </Badge>
            {isOwner ? <Badge variant="outline">あなたの出品</Badge> : null}
          </div>
          <h1 className="text-2xl leading-snug font-bold break-words sm:text-3xl">
            {item.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            {item.category} ・ {item.condition}
          </p>
          <p className="text-sm">
            <span className="text-muted-foreground">出品者</span>{" "}
            <span className="font-semibold">{item.nickname}</span>
          </p>

          <dl className="divide-y rounded-xl border">
            {details.map(([label, content]) => (
              <div
                key={label}
                className="grid gap-1 p-4 sm:grid-cols-[9rem_1fr]"
              >
                <dt className="text-sm font-semibold text-muted-foreground">
                  {label}
                </dt>
                <dd className="text-sm break-words whitespace-pre-wrap">
                  {content}
                </dd>
              </div>
            ))}
          </dl>

          {canOffer ? (
            <Button asChild size="lg" className="hidden w-full lg:inline-flex">
              <Link href={`/items/${id}/offer`}>
                <ArrowLeftRight aria-hidden="true" />
                この出品に交換を申し込む
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      <section aria-labelledby="description-heading" className="space-y-3">
        <h2 id="description-heading" className="text-lg font-bold">
          商品の説明
        </h2>
        <p className="rounded-xl border bg-card p-4 text-sm leading-relaxed break-words whitespace-pre-wrap">
          {item.description}
        </p>
      </section>

      {user.role === "admin" && item.status !== "closed" ? (
        <section
          aria-labelledby="admin-heading"
          className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4"
        >
          <h2 id="admin-heading" className="text-sm font-bold">
            管理者メニュー
          </h2>
          <p className="text-sm text-muted-foreground">
            不適切な出品を、一覧と詳細から見えなくします。
            {item.status === "matched"
              ? "進行中の取引はキャンセルされます。"
              : null}
          </p>
          <ConfirmActionButton
            label={
              <>
                <Trash2 aria-hidden="true" />
                この出品を削除
              </>
            }
            title="この出品を削除しますか？"
            description={
              <p>
                「{item.title}
                」を一覧と詳細から見えなくします（出品者本人には「公開終了」として残ります）。
                {item.status === "matched"
                  ? "この出品には進行中の取引があり、削除すると取引もキャンセルされます。"
                  : null}
                未対応の要望は「見送り」になります。この操作は画面からは元に戻せません。
              </p>
            }
            confirmLabel="削除する"
            request={{ url: `/api/admin/items/${id}`, method: "DELETE" }}
            redirectTo="/items"
            variant="destructive"
          />
        </section>
      ) : null}
      {isOwner && received?.ok ? (
        <ReceivedOffers
          itemId={id}
          itemStatus={item.status}
          offers={received.offers}
        />
      ) : null}
      {item.status === "open" && commentList?.ok ? (
        <ItemComments
          itemId={id}
          comments={commentList.comments}
          isAdmin={user.role === "admin"}
        />
      ) : null}

      {canOffer ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 p-3 backdrop-blur lg:hidden">
          <Button asChild size="lg" className="w-full">
            <Link href={`/items/${id}/offer`}>
              <ArrowLeftRight aria-hidden="true" />
              この出品に交換を申し込む
            </Link>
          </Button>
        </div>
      ) : null}
    </article>
  );
}
