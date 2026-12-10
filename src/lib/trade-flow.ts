import "server-only";
import { and, asc, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { items, messages, offers, trades } from "@/db/schema";

type Trade = typeof trades.$inferSelect;

export class TradeError extends Error {
  constructor(
    readonly status: 403 | 404 | 409,
    message: string,
  ) {
    super(message);
  }
}

function requireParticipant(trade: Trade | undefined, userId: number): Trade {
  if (!trade) throw new TradeError(404, "取引が見つかりません");
  if (trade.ownerId !== userId && trade.requesterId !== userId) {
    throw new TradeError(403, "取引の当事者のみ利用できます");
  }
  return trade;
}

export async function getTradeDetail(tradeId: number, userId: number) {
  const [row] = await db
    .select({
      trade: trades,
      itemTitle: items.title,
      offerTitle: offers.title,
    })
    .from(trades)
    .innerJoin(items, eq(items.id, trades.itemId))
    .innerJoin(offers, eq(offers.id, trades.offerId))
    .where(eq(trades.id, tradeId));
  const trade = requireParticipant(row?.trade, userId);
  return { ...trade, itemTitle: row.itemTitle, offerTitle: row.offerTitle };
}

export async function recordTradeCheck(
  tradeId: number,
  userId: number,
  input: { check: "ok" } | { check: "unsatisfied"; reason: string },
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(trades)
      .where(eq(trades.id, tradeId))
      .for("update");
    const trade = requireParticipant(row, userId);
    if (trade.status !== "matched")
      throw new TradeError(409, "この取引は終了しています");
    const ownCheck =
      trade.ownerId === userId ? trade.ownerCheck : trade.requesterCheck;
    if (ownCheck === "ok") {
      if (input.check === "ok") return { status: trade.status };
      throw new TradeError(409, "送信済みの現物確認は変更できません");
    }
    const changes =
      trade.ownerId === userId
        ? { ownerCheck: input.check }
        : { requesterCheck: input.check };
    const otherCheck =
      trade.ownerId === userId ? trade.requesterCheck : trade.ownerCheck;
    const status =
      input.check === "unsatisfied"
        ? "cancelled"
        : otherCheck === "ok"
          ? "completed"
          : "matched";
    const now = new Date();
    if (status !== "matched") {
      const updated = await tx
        .update(items)
        .set({
          status: status === "completed" ? "completed" : "open",
          updatedAt: now,
        })
        .where(and(eq(items.id, trade.itemId), eq(items.status, "matched")))
        .returning({ id: items.id });
      if (updated.length === 0)
        throw new TradeError(409, "出品の状態が変わりました");
    }
    await tx
      .update(trades)
      .set({
        ...changes,
        status,
        cancelReason: input.check === "unsatisfied" ? input.reason : null,
        updatedAt: now,
      })
      .where(eq(trades.id, tradeId));
    return { status };
  });
}

export async function listTradeMessages(tradeId: number, userId: number) {
  const [trade] = await db.select().from(trades).where(eq(trades.id, tradeId));
  requireParticipant(trade, userId);
  return db
    .select({
      id: messages.id,
      senderId: messages.senderId,
      body: messages.body,
    })
    .from(messages)
    .where(eq(messages.tradeId, tradeId))
    .orderBy(asc(messages.createdAt), asc(messages.id));
}

export async function sendTradeMessage(
  tradeId: number,
  userId: number,
  body: string,
) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(trades)
      .where(eq(trades.id, tradeId))
      .for("update");
    const trade = requireParticipant(row, userId);
    if (trade.status !== "matched")
      throw new TradeError(409, "この取引は終了しています");
    const [message] = await tx
      .insert(messages)
      .values({ tradeId, senderId: userId, body })
      .returning({ id: messages.id });
    if (!message) throw new Error("Message insert returned no row");
    return message;
  });
}

export function tradeParticipantFilter(userId: number) {
  return or(eq(trades.ownerId, userId), eq(trades.requesterId, userId));
}
