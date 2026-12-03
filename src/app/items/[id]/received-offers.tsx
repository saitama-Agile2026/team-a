"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDateTime } from "@/lib/format-datetime";
import type { ReceivedOffer } from "@/lib/offers/types";

const OFFER_STATUS_LABEL = {
  pending: "確認待ち",
  accepted: "承諾済み",
  declined: "見送り",
} as const;

type Props = {
  itemId: number;
  itemStatus: "open" | "matched" | "completed" | "closed";
  offers: ReceivedOffer[];
};

export function ReceivedOffers({ itemId, itemStatus, offers }: Props) {
  const hasPending = offers.some((offer) => offer.status === "pending");

  return (
    <section aria-labelledby="received-offers-heading" className="mt-8">
      <h2
        id="received-offers-heading"
        className="text-[16px] font-bold text-[var(--text)]"
      >
        届いた要望
      </h2>
      {itemStatus === "open" && hasPending ? (
        <p className="mt-1 text-[12px] leading-relaxed text-[var(--muted)]">
          1件を承諾すると、この出品は成立し、ほかの要望は見送りになります。
        </p>
      ) : null}
      {offers.length === 0 ? (
        <p className="mt-3 text-[13px] text-[var(--muted)]">
          届いた要望はまだありません。
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {offers.map((offer) => (
            <li key={offer.id}>
              <OfferCard
                itemId={itemId}
                itemStatus={itemStatus}
                offer={offer}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function OfferCard({
  itemId,
  itemStatus,
  offer,
}: {
  itemId: number;
  itemStatus: Props["itemStatus"];
  offer: ReceivedOffer;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canAccept = itemStatus === "open" && offer.status === "pending";

  async function accept() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/items/${itemId}/offers/${offer.id}/accept`,
        { method: "POST", cache: "no-store" },
      );
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        setError(data?.error ?? "承諾に失敗しました");
        setPending(false);
        return;
      }
      router.refresh();
    } catch {
      setError("承諾に失敗しました");
      setPending(false);
    }
  }

  return (
    <article className="rounded-[16px] border border-[var(--line)] bg-[var(--input)] p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12px] text-[var(--muted)]">
          {offer.requesterNickname}
          <span className="mx-1">・</span>
          {formatDateTime(offer.createdAt)}
        </p>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${statusClass(offer.status)}`}
        >
          {OFFER_STATUS_LABEL[offer.status]}
        </span>
      </div>
      <h3 className="mt-2 text-[14px] font-bold text-[var(--text)]">
        {offer.title}
      </h3>
      <p className="mt-1 text-[11px] text-[var(--muted)]">
        {offer.category} ・ {offer.condition}
      </p>
      <p className="mt-2 text-[13px] leading-relaxed whitespace-pre-wrap break-words text-[var(--text)]">
        {offer.description}
      </p>
      {offer.message ? (
        <p className="mt-2 text-[12px] leading-relaxed whitespace-pre-wrap break-words text-[var(--muted)]">
          {offer.message}
        </p>
      ) : null}
      {offer.images.length > 0 ? (
        <ul className="mt-3 flex gap-2">
          {offer.images.map((image) => (
            <li key={image.id}>
              {/* biome-ignore lint/performance/noImgElement: 画像のホストはアップロード先に依存する */}
              <img
                src={image.url}
                alt={`${offer.title}の画像`}
                className="h-16 w-16 rounded-[10px] object-cover"
              />
            </li>
          ))}
        </ul>
      ) : null}
      {canAccept ? (
        <button
          type="button"
          onClick={accept}
          disabled={pending}
          aria-label={`${offer.title}を承諾する`}
          className="mt-3 cursor-pointer rounded-[12px] bg-[var(--accent)] px-4 py-[10px] text-[12px] font-extrabold text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          {pending ? "承諾しています..." : "この要望を承諾する"}
        </button>
      ) : null}
      {error ? (
        <p className="mt-2 text-[12px] font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </article>
  );
}

function statusClass(status: ReceivedOffer["status"]) {
  if (status === "accepted") return "bg-green-50 text-green-800";
  if (status === "declined") return "bg-[var(--soft)] text-[var(--muted)]";
  return "bg-[var(--soft)] text-[var(--accent)]";
}
