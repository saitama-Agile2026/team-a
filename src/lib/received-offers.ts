import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { items, offerImages, offers, trades, users } from "@/db/schema";

export type ReceivedOffer = {
  id: number;
  title: string;
  description: string;
  category: string;
  condition: string;
  message: string | null;
  status: "pending" | "accepted" | "declined";
  trade: { id: number; status: "matched" | "completed" | "cancelled" } | null;
  createdAt: string;
  requesterNickname: string;
  images: { id: number; url: string }[];
};

export type ListReceivedOffersResult =
  | { ok: true; offers: ReceivedOffer[] }
  | { ok: false; status: 403 | 404; error: string };

/** 出品者本人に、届いた要望を返す。確認待ちを先に並べる（無効化ユーザーの要望を除く） */
export async function listReceivedOffers(
  itemId: number,
  userId: number,
): Promise<ListReceivedOffersResult> {
  const [item] = await db
    .select({ ownerId: items.ownerId })
    .from(items)
    .where(eq(items.id, itemId))
    .limit(1);
  if (!item) return { ok: false, status: 404, error: "出品が見つかりません" };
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
      trade: { id: trades.id, status: trades.status },
      createdAt: offers.createdAt,
      requesterNickname: users.nickname,
    })
    .from(offers)
    .innerJoin(users, eq(users.id, offers.requesterId))
    .leftJoin(trades, eq(trades.offerId, offers.id))
    // 無効化されたユーザーの要望は非表示にする（承諾も不可。acceptOffer 側でも拒否する）
    .where(and(eq(offers.itemId, itemId), eq(users.isActive, true)));

  function rank(row: (typeof rows)[number]) {
    if (row.trade?.status === "matched") return 0;
    return row.status === "pending" && !row.trade ? 1 : 2;
  }
  rows.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      b.createdAt.getTime() - a.createdAt.getTime() ||
      b.id - a.id,
  );

  const imagesByOffer = new Map<number, { id: number; url: string }[]>();
  if (rows.length > 0) {
    const images = await db
      .select({
        id: offerImages.id,
        offerId: offerImages.offerId,
        url: offerImages.url,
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
      list.push({ id: image.id, url: image.url });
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
      trade: row.trade,
      createdAt: row.createdAt.toISOString(),
      requesterNickname: row.requesterNickname,
      images: imagesByOffer.get(row.id) ?? [],
    })),
  };
}
