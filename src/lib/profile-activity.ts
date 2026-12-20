import "server-only";
import { and, count, desc, eq, exists, ne, notExists } from "drizzle-orm";
import { db } from "@/db";
import { items, offers, trades, users } from "@/db/schema";
import { tradeParticipantFilter } from "@/lib/trade-flow";

export const activityTitles = {
  listed: "自分の出品",
  sent: "送った要望",
  received: "受けた要望",
  active: "進行中の取引",
  history: "取引履歴",
} as const;

export type ActivitySection = keyof typeof activityTitles;

export function isActivitySection(value: string): value is ActivitySection {
  return Object.hasOwn(activityTitles, value);
}

const PAGE_SIZE = 20;

function offerFilter(userId: number, sent: boolean) {
  // 過去に見送りへ上書きされた要望も、対応する取引の履歴で確認する。
  const existingTrade = db
    .select({ id: trades.id })
    .from(trades)
    .where(eq(trades.offerId, offers.id));
  // 受けた要望からは、無効化されたユーザーの分を除く（出品詳細の一覧と揃える）
  const activeRequester = db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, offers.requesterId), eq(users.isActive, true)));
  // 送った要望からは、出品者が無効化されて見えなくなった出品への要望を除く
  const activeOwner = db
    .select({ id: items.id })
    .from(items)
    .innerJoin(users, eq(users.id, items.ownerId))
    .where(and(eq(items.id, offers.itemId), eq(users.isActive, true)));
  return and(
    sent
      ? and(eq(offers.requesterId, userId), exists(activeOwner))
      : and(eq(items.ownerId, userId), exists(activeRequester)),
    ne(offers.status, "accepted"),
    notExists(existingTrade),
  );
}

function tradeFilter(userId: number, active: boolean) {
  return and(
    tradeParticipantFilter(userId),
    active ? eq(trades.status, "matched") : ne(trades.status, "matched"),
  );
}

function listedQuery(userId: number) {
  return db
    .select({ id: items.id, title: items.title, status: items.status })
    .from(items)
    .where(eq(items.ownerId, userId))
    .orderBy(desc(items.id));
}

function offersQuery(userId: number, sent: boolean) {
  return db
    .select({
      id: offers.id,
      title: offers.title,
      status: offers.status,
      itemId: items.id,
      itemTitle: items.title,
    })
    .from(offers)
    .innerJoin(items, eq(offers.itemId, items.id))
    .where(offerFilter(userId, sent))
    .orderBy(desc(offers.id));
}

function tradesQuery(userId: number, active: boolean) {
  return db
    .select({ id: trades.id, title: items.title, status: trades.status })
    .from(trades)
    .innerJoin(items, eq(trades.itemId, items.id))
    .where(tradeFilter(userId, active))
    .orderBy(desc(trades.updatedAt), desc(trades.id));
}

export async function getProfileActivity(userId: number) {
  const [listed, sent, received, active, history] = await Promise.all([
    listedQuery(userId),
    offersQuery(userId, true),
    offersQuery(userId, false),
    tradesQuery(userId, true),
    tradesQuery(userId, false),
  ]);
  return { listed, sent, received, active, history };
}

export async function getProfileActivityCounts(userId: number) {
  const [listed, sent, received, active, history] = await Promise.all([
    db.$count(items, eq(items.ownerId, userId)),
    db.$count(offers, offerFilter(userId, true)),
    db
      .select({ value: count() })
      .from(offers)
      .innerJoin(items, eq(offers.itemId, items.id))
      .where(offerFilter(userId, false)),
    db.$count(trades, tradeFilter(userId, true)),
    db.$count(trades, tradeFilter(userId, false)),
  ]);
  return { listed, sent, received: received[0]?.value ?? 0, active, history };
}

export async function getProfileActivityPage(
  userId: number,
  section: ActivitySection,
  page: number,
) {
  const offset = (page - 1) * PAGE_SIZE;
  const limit = PAGE_SIZE + 1;
  let rows: { id: number; title: string; status: string; href: string }[];

  if (section === "listed") {
    rows = (await listedQuery(userId).limit(limit).offset(offset)).map(
      (row) => ({ ...row, href: `/items/${row.id}` }),
    );
  } else if (section === "sent" || section === "received") {
    rows = (
      await offersQuery(userId, section === "sent")
        .limit(limit)
        .offset(offset)
    ).map((row) => ({
      ...row,
      title: `${row.itemTitle} ／ ${row.title}`,
      href: `/items/${row.itemId}`,
    }));
  } else {
    rows = (
      await tradesQuery(userId, section === "active")
        .limit(limit)
        .offset(offset)
    ).map((row) => ({ ...row, href: `/trades/${row.id}` }));
  }

  return { rows: rows.slice(0, PAGE_SIZE), hasNext: rows.length > PAGE_SIZE };
}
