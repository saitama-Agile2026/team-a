import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { items, offerImages, offers, users } from "@/db/schema";
import type { ReceivedOffer, ReceivedOfferImage } from "./types";

export type { ReceivedOffer, ReceivedOfferImage };

export type ListReceivedOffersResult =
  | { ok: true; offers: ReceivedOffer[] }
  | { ok: false; status: 403 | 404; error: string };

/** 出品者本人に、その出品へ届いた要望を返す。pending を先に並べる */
export async function listReceivedOffers(
  itemId: number,
  userId: number,
): Promise<ListReceivedOffersResult> {
  const [item] = await db
    .select({ ownerId: items.ownerId })
    .from(items)
    .where(eq(items.id, itemId))
    .limit(1);

  if (!item) {
    return { ok: false, status: 404, error: "出品が見つかりません" };
  }
  if (item.ownerId !== userId) {
    return {
      ok: false,
      status: 403,
      error: "届いた要望を見られるのは出品者だけです",
    };
  }

  const rows = await db
    .select({
      id: offers.id,
      title: offers.title,
      description: offers.description,
      category: offers.category,
      condition: offers.condition,
      message: offers.message,
      status: offers.status,
      createdAt: offers.createdAt,
      requesterNickname: users.nickname,
    })
    .from(offers)
    .innerJoin(users, eq(users.id, offers.requesterId))
    .where(eq(offers.itemId, itemId));

  rows.sort((a, b) => {
    const rank = (status: typeof a.status) => (status === "pending" ? 0 : 1);
    const byStatus = rank(a.status) - rank(b.status);
    if (byStatus !== 0) return byStatus;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  const imagesByOffer = new Map<number, ReceivedOfferImage[]>();
  if (rows.length > 0) {
    const images = await db
      .select({
        id: offerImages.id,
        offerId: offerImages.offerId,
        url: offerImages.url,
        sortOrder: offerImages.sortOrder,
      })
      .from(offerImages)
      .where(
        inArray(
          offerImages.offerId,
          rows.map((row) => row.id),
        ),
      )
      .orderBy(asc(offerImages.sortOrder), asc(offerImages.id));

    for (const image of images) {
      const list = imagesByOffer.get(image.offerId) ?? [];
      list.push({
        id: image.id,
        url: image.url,
        sortOrder: image.sortOrder,
      });
      imagesByOffer.set(image.offerId, list);
    }
  }

  return {
    ok: true,
    offers: rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      category: row.category,
      condition: row.condition,
      message: row.message,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      requesterNickname: row.requesterNickname,
      images: imagesByOffer.get(row.id) ?? [],
    })),
  };
}
