import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { items, offers, trades } from "@/db/schema";

const ALREADY_MATCHED = "既に成立済みです";

export type AcceptOfferResult =
  | { ok: true; tradeId: number }
  | { ok: false; status: 400 | 403 | 404 | 409; error: string };

class OfferActionError extends Error {
  readonly status: 400 | 403 | 404 | 409;

  constructor(status: 400 | 403 | 404 | 409, message: string) {
    super(message);
    this.name = "OfferActionError";
    this.status = status;
  }
}

/**
 * 出品者本人が要望を1件承諾する。
 * items.status が open の行だけを matched に更新し、0件なら成立済みとして中断する。
 */
export async function acceptOffer(
  itemId: number,
  offerId: number,
  userId: number,
): Promise<AcceptOfferResult> {
  try {
    const tradeId = await db.transaction(async (tx) => {
      const [item] = await tx
        .select({
          id: items.id,
          ownerId: items.ownerId,
          status: items.status,
        })
        .from(items)
        .where(eq(items.id, itemId))
        .limit(1)
        .for("update");

      if (!item) {
        throw new OfferActionError(404, "出品が見つかりません");
      }
      if (item.ownerId !== userId) {
        throw new OfferActionError(
          403,
          "この出品の要望を承諾できるのは出品者だけです",
        );
      }

      const [offer] = await tx
        .select({
          id: offers.id,
          itemId: offers.itemId,
          requesterId: offers.requesterId,
          status: offers.status,
        })
        .from(offers)
        .where(eq(offers.id, offerId))
        .limit(1)
        .for("update");

      if (!offer || offer.itemId !== itemId) {
        throw new OfferActionError(404, "要望が見つかりません");
      }
      if (offer.requesterId === item.ownerId) {
        throw new OfferActionError(400, "自分の要望は承諾できません");
      }
      if (offer.status !== "pending") {
        throw new OfferActionError(409, "この要望は承諾できません");
      }
      if (item.status !== "open") {
        throw new OfferActionError(
          409,
          item.status === "closed"
            ? "この出品は承諾できません"
            : ALREADY_MATCHED,
        );
      }

      const now = new Date();
      // 同時承諾では、この条件付き UPDATE が先に成功した方だけが成立する
      const matched = await tx
        .update(items)
        .set({ status: "matched", updatedAt: now })
        .where(and(eq(items.id, itemId), eq(items.status, "open")))
        .returning({ id: items.id });
      if (matched.length === 0) {
        throw new OfferActionError(409, ALREADY_MATCHED);
      }

      const [trade] = await tx
        .insert(trades)
        .values({
          itemId,
          offerId,
          ownerId: item.ownerId,
          requesterId: offer.requesterId,
        })
        .returning({ id: trades.id });
      if (!trade) {
        throw new Error("trade insert returned no row");
      }

      const accepted = await tx
        .update(offers)
        .set({ status: "accepted", updatedAt: now })
        .where(and(eq(offers.id, offerId), eq(offers.status, "pending")))
        .returning({ id: offers.id });
      if (accepted.length === 0) {
        throw new OfferActionError(409, "この要望は承諾できません");
      }

      await tx
        .update(offers)
        .set({ status: "declined", updatedAt: now })
        .where(and(eq(offers.itemId, itemId), ne(offers.id, offerId)));

      return trade.id;
    });

    return { ok: true, tradeId };
  } catch (error) {
    if (error instanceof OfferActionError) {
      return { ok: false, status: error.status, error: error.message };
    }
    if (isUniqueViolation(error)) {
      return { ok: false, status: 409, error: ALREADY_MATCHED };
    }
    throw error;
  }
}

function isUniqueViolation(error: unknown): boolean {
  const seen = new Set<unknown>();
  let current: unknown = error;
  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current);
    if ((current as { code?: string }).code === "23505") return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}
