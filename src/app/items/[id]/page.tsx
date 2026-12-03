import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BrandHeader, KururiShell } from "@/components/kururi-shell";
import { getCurrentUser } from "@/lib/auth/authz";
import { listItemComments } from "@/lib/comments/comments";
import { formatDateTime } from "@/lib/format-datetime";
import { getPublicItem } from "@/lib/items/get-item";
import { listReceivedOffers } from "@/lib/offers/list-received";
import { parsePositiveInt } from "@/lib/parse-id";
import { ItemComments } from "./comments";
import { ReceivedOffers } from "./received-offers";

export const metadata: Metadata = {
  title: "出品 | くるり",
};

type Props = {
  params: Promise<{ id: string }>;
};

const ITEM_STATUS_LABEL = {
  open: "公開中",
  matched: "成立",
  completed: "完了",
  closed: "取り下げ",
} as const;

export default function ItemPage({ params }: Props) {
  return (
    <KururiShell>
      <Suspense fallback={<ItemDetailSkeleton />}>
        <ItemDetail params={params} />
      </Suspense>
    </KururiShell>
  );
}

async function ItemDetail({ params }: Props) {
  await connection();
  const { id } = await params;
  const itemId = parsePositiveInt(id);
  if (itemId === null) notFound();

  const [item, user] = await Promise.all([
    getPublicItem(itemId),
    getCurrentUser(),
  ]);
  if (!item) notFound();

  const isOwner = user?.id === item.ownerId;
  const [received, commentList] = await Promise.all([
    isOwner && user
      ? listReceivedOffers(item.id, user.id)
      : Promise.resolve(null),
    item.status === "open" ? listItemComments(item.id) : Promise.resolve(null),
  ]);

  return (
    <div className="px-7 pt-[23px] pb-8">
      <BrandHeader />
      <article className="mt-6">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-[23px] leading-snug font-black tracking-[-0.04em] text-[var(--text)]">
            {item.title}
          </h1>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${itemStatusClass(item.status)}`}
          >
            {ITEM_STATUS_LABEL[item.status]}
          </span>
        </div>
        <p className="mt-2 text-[12px] text-[var(--muted)]">
          {item.ownerNickname}
          <span className="mx-1">・</span>
          {item.category} ・ {item.condition}
          <span className="mx-1">・</span>
          {formatDateTime(item.createdAt)}
        </p>
        {item.images.length > 0 ? (
          <ul className="mt-4 flex gap-2 overflow-x-auto">
            {item.images.map((image) => (
              <li key={image.id} className="shrink-0">
                {/* biome-ignore lint/performance/noImgElement: 画像のホストはアップロード先に依存する */}
                <img
                  src={image.url}
                  alt={`${item.title}の画像`}
                  className="h-36 w-36 rounded-[14px] object-cover"
                />
              </li>
            ))}
          </ul>
        ) : null}
        <p className="mt-4 text-[13px] leading-relaxed whitespace-pre-wrap break-words text-[var(--text)]">
          {item.description}
        </p>
        {item.wantedCategory || item.wantedText ? (
          <div className="mt-4 rounded-[16px] border border-[var(--line)] bg-[var(--soft)] px-4 py-3">
            <h2 className="text-[12px] font-extrabold text-[var(--text)]">
              欲しいもの
            </h2>
            {item.wantedCategory ? (
              <p className="mt-1 text-[12px] text-[var(--muted)]">
                {item.wantedCategory}
              </p>
            ) : null}
            {item.wantedText ? (
              <p className="mt-1 text-[13px] leading-relaxed whitespace-pre-wrap break-words text-[var(--text)]">
                {item.wantedText}
              </p>
            ) : null}
          </div>
        ) : null}
        {item.pickupNote ? (
          <p className="mt-3 text-[12px] leading-relaxed whitespace-pre-wrap break-words text-[var(--muted)]">
            受け渡し: {item.pickupNote}
          </p>
        ) : null}
      </article>

      {isOwner && received?.ok ? (
        <ReceivedOffers
          itemId={item.id}
          itemStatus={item.status}
          offers={received.offers}
        />
      ) : null}

      {item.status === "open" && commentList?.ok ? (
        <ItemComments
          itemId={item.id}
          comments={commentList.comments}
          canPost={user !== null}
        />
      ) : null}
    </div>
  );
}

function itemStatusClass(status: keyof typeof ITEM_STATUS_LABEL) {
  if (status === "open") return "bg-[var(--soft)] text-[var(--accent)]";
  if (status === "matched") return "bg-amber-50 text-amber-800";
  if (status === "completed") return "bg-green-50 text-green-800";
  return "bg-[var(--soft)] text-[var(--muted)]";
}

function ItemDetailSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="読み込み中"
      className="px-7 pt-[23px] pb-8"
    >
      <BrandHeader />
      <div className="mt-6 h-7 w-40 animate-pulse rounded-lg bg-[var(--line)]" />
      <div className="mt-3 h-4 w-56 animate-pulse rounded-lg bg-[var(--line)]" />
      <div className="mt-4 h-24 animate-pulse rounded-[16px] bg-[var(--soft)]" />
    </section>
  );
}
