import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { itemImages, items, users } from "@/db/schema";

export type PublicItemImage = {
  id: number;
  url: string;
  sortOrder: number;
};

export type PublicItem = {
  id: number;
  ownerId: number;
  title: string;
  description: string;
  category: string;
  condition: string;
  wantedCategory: string | null;
  wantedText: string | null;
  pickupNote: string | null;
  status: "open" | "matched" | "completed" | "closed";
  ownerNickname: string;
  createdAt: Date;
  images: PublicItemImage[];
};

/** 出品詳細に出す公開情報。メールアドレスは含めない */
export async function getPublicItem(
  itemId: number,
): Promise<PublicItem | null> {
  const [item] = await db
    .select({
      id: items.id,
      ownerId: items.ownerId,
      title: items.title,
      description: items.description,
      category: items.category,
      condition: items.condition,
      wantedCategory: items.wantedCategory,
      wantedText: items.wantedText,
      pickupNote: items.pickupNote,
      status: items.status,
      ownerNickname: users.nickname,
      createdAt: items.createdAt,
    })
    .from(items)
    .innerJoin(users, eq(users.id, items.ownerId))
    .where(eq(items.id, itemId))
    .limit(1);

  if (!item) return null;

  const images = await db
    .select({
      id: itemImages.id,
      url: itemImages.url,
      sortOrder: itemImages.sortOrder,
    })
    .from(itemImages)
    .where(eq(itemImages.itemId, itemId))
    .orderBy(asc(itemImages.sortOrder), asc(itemImages.id));

  return { ...item, images };
}
