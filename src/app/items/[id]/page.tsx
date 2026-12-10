import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BrandHeader, KururiShell } from "@/components/kururi-shell";
import { requireUser } from "@/lib/auth/authz";
import { listItemComments } from "@/lib/comments";
import { getItem, getItemImages } from "@/lib/items";
import { listReceivedOffers } from "@/lib/received-offers";
import { offerUnavailableReason } from "@/lib/validation/offers";
import { ItemComments } from "./comments";
import { ReceivedOffers } from "./received-offers";

type Props = { params: Promise<{ id: string }> };
const statusLabels = {
  open: "公開中",
  matched: "交換成立",
  completed: "交換完了",
  closed: "公開終了",
};

export default function ItemPage(props: Props) {
  return (
    <KururiShell>
      <div className="p-7">
        <BrandHeader />
        <Suspense
          fallback={
            <output className="block py-6">出品を読み込んでいます…</output>
          }
        >
          <ItemDetail {...props} />
        </Suspense>
      </div>
    </KururiShell>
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
  return (
    <article className="mx-auto w-full max-w-3xl space-y-5 pt-4">
      <Link href="/items" className="ui-back">
        ← 出品一覧
      </Link>
      <p className="w-fit rounded-full bg-[var(--soft)] px-3 py-1.5 text-sm font-bold text-[var(--accent)]">
        {expired ? "公開終了" : statusLabels[item.status]}
        {item.ownerId === user.id && "・あなたの出品"}
      </p>
      <h1 className="text-2xl font-bold break-words">{item.title}</h1>
      {images.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {images.map((image) => (
            <Image
              key={image.id}
              src={image.url}
              alt={item.title}
              width={440}
              height={330}
              unoptimized
              className="aspect-[4/3] w-full rounded-xl border border-[var(--line)] bg-white object-contain only:col-span-full"
            />
          ))}
        </div>
      )}
      <dl className="ui-panel grid gap-4 text-sm sm:grid-cols-2">
        {[
          ["出品者", item.nickname],
          ["カテゴリ", item.category],
          ["商品の状態", item.condition],
          ["説明", item.description],
          ["欲しい物のカテゴリ", item.wantedCategory || "指定なし"],
          ["交換で欲しい物", item.wantedText || "指定なし"],
          ["受け渡し希望", item.pickupNote || "相談して決定"],
        ].map(([label, content]) => (
          <div
            key={label}
            className={label === "説明" ? "sm:col-span-2" : undefined}
          >
            <dt className="mb-1 font-bold">{label}</dt>
            <dd className="whitespace-pre-wrap break-words">{content}</dd>
          </div>
        ))}
      </dl>
      {!offerUnavailableReason(item, user.id) && (
        <Link href={`/items/${id}/offer`} className="ui-button w-full">
          この出品に交換を申し込む
        </Link>
      )}
      {isOwner && received?.ok ? (
        <ReceivedOffers
          itemId={id}
          itemStatus={item.status}
          offers={received.offers}
        />
      ) : null}
      {item.status === "open" && commentList?.ok ? (
        <ItemComments itemId={id} comments={commentList.comments} />
      ) : null}
    </article>
  );
}
