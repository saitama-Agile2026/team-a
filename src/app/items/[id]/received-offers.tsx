"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { ReceivedOffer } from "@/lib/received-offers";

const statusLabels = {
  pending: "確認待ち",
  accepted: "承諾済み",
  declined: "見送り",
} as const;

const tradeStatusLabels = {
  matched: "取引進行中",
  completed: "取引完了",
  cancelled: "取引キャンセル",
} as const;

export function ReceivedOffers({
  itemId,
  itemStatus,
  offers,
}: {
  itemId: number;
  itemStatus: "open" | "matched" | "completed" | "closed";
  offers: ReceivedOffer[];
}) {
  const hasPending = offers.some(
    (offer) => offer.status === "pending" && !offer.trade,
  );
  return (
    <section className="space-y-3" aria-labelledby="received-offers-heading">
      <h2 id="received-offers-heading" className="font-bold">
        届いた要望
      </h2>
      {itemStatus === "open" && hasPending ? (
        <p className="text-sm text-[var(--muted)]">
          1件を承諾すると、この出品は成立し、ほかの確認待ちの要望は見送りになります。
        </p>
      ) : null}
      {offers.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">
          届いた要望はまだありません。
        </p>
      ) : (
        <ul className="space-y-3">
          {offers.map((offer) => (
            <OfferCard
              key={offer.id}
              itemId={itemId}
              itemStatus={itemStatus}
              offer={offer}
            />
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
  itemStatus: "open" | "matched" | "completed" | "closed";
  offer: ReceivedOffer;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const canAccept =
    itemStatus === "open" && offer.status === "pending" && !offer.trade;

  async function accept() {
    setPending(true);
    setError("");
    try {
      const response = await fetch(
        `/api/items/${itemId}/offers/${offer.id}/accept`,
        { method: "POST" },
      );
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        tradeId?: number;
      } | null;
      if (!response.ok) {
        setError(data?.error ?? "承諾に失敗しました");
        setPending(false);
        return;
      }
      if (data?.tradeId) {
        router.push(`/trades/${data.tradeId}`);
      } else {
        router.refresh();
      }
    } catch {
      setError("承諾に失敗しました");
      setPending(false);
    }
  }

  return (
    <li className="space-y-2 rounded-xl border border-[var(--line)] p-4 text-sm">
      <p className="text-[var(--muted)]">
        {offer.requesterNickname} ・{" "}
        {offer.trade
          ? tradeStatusLabels[offer.trade.status]
          : statusLabels[offer.status]}
      </p>
      <h3 className="font-bold break-words">{offer.title}</h3>
      <p className="text-[var(--muted)]">
        {offer.category} ・ {offer.condition}
      </p>
      <p className="whitespace-pre-wrap break-words">{offer.description}</p>
      {offer.message ? (
        <p className="whitespace-pre-wrap break-words text-[var(--muted)]">
          {offer.message}
        </p>
      ) : null}
      {offer.images.map((image) => (
        <Image
          key={image.id}
          src={image.url}
          alt={offer.title}
          width={440}
          height={330}
          unoptimized
          className="h-auto w-full rounded-xl object-contain"
        />
      ))}
      {offer.trade && (
        <Link href={`/trades/${offer.trade.id}`} className="ui-back">
          {offer.trade.status === "matched"
            ? "進行中の取引を開く"
            : "この取引の履歴を開く"}
        </Link>
      )}
      {canAccept ? (
        <button
          type="button"
          onClick={accept}
          disabled={pending}
          className="rounded-xl bg-[var(--accent)] px-4 py-2 font-bold text-white disabled:opacity-50"
        >
          {pending ? "承諾しています…" : "この要望を承諾する"}
        </button>
      ) : null}
      {error ? (
        <p className="text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </li>
  );
}
