"use client";

import { ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
    <section className="space-y-4" aria-labelledby="received-offers-heading">
      <div className="space-y-1">
        <h2 id="received-offers-heading" className="text-lg font-bold">
          届いた要望
          <span className="ml-2 text-sm font-normal text-muted-foreground">
            {offers.length}件
          </span>
        </h2>
        {itemStatus === "open" && hasPending ? (
          <p className="text-sm text-muted-foreground">
            1件を承諾すると、この出品は成立し、ほかの確認待ちの要望は見送りになります。
          </p>
        ) : null}
      </div>
      {offers.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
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
    <li className="space-y-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">{offer.requesterNickname}</p>
        <Badge
          variant={
            offer.status === "pending" && !offer.trade ? "default" : "secondary"
          }
        >
          {offer.trade
            ? tradeStatusLabels[offer.trade.status]
            : statusLabels[offer.status]}
        </Badge>
      </div>
      <div className="space-y-1">
        <h3 className="font-bold break-words">{offer.title}</h3>
        <p className="text-sm text-muted-foreground">
          {offer.category} ・ {offer.condition}
        </p>
      </div>
      <p className="text-sm break-words whitespace-pre-wrap">
        {offer.description}
      </p>
      {offer.message ? (
        <p className="rounded-lg bg-muted p-3 text-sm break-words whitespace-pre-wrap">
          {offer.message}
        </p>
      ) : null}
      {offer.images.length > 0 ? (
        <ul className="grid grid-cols-3 gap-2">
          {offer.images.map((image) => (
            <li
              key={image.id}
              className="relative aspect-square overflow-hidden rounded-lg border bg-muted"
            >
              <Image
                src={image.url}
                alt={offer.title}
                fill
                sizes="(min-width: 768px) 200px, 33vw"
                unoptimized
                className="object-cover"
              />
            </li>
          ))}
        </ul>
      ) : null}
      {offer.trade ? (
        <Button asChild variant="outline">
          <Link href={`/trades/${offer.trade.id}`}>
            <ExternalLink aria-hidden="true" />
            {offer.trade.status === "matched"
              ? "進行中の取引を開く"
              : "この取引の履歴を開く"}
          </Link>
        </Button>
      ) : null}
      {canAccept ? (
        <Button type="button" onClick={accept} disabled={pending}>
          {pending ? "承諾しています…" : "この要望を承諾する"}
        </Button>
      ) : null}
      {error ? (
        <p className="text-sm font-medium text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </li>
  );
}
