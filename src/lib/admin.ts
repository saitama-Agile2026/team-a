import "server-only";
import { and, asc, eq, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { comments, items, offers, trades, users } from "@/db/schema";

// 管理者機能（#57）のDB操作。呼び出し側（Route Handler / ページ）で
// 必ず管理者かどうかを確認してから使うこと（authorizeAdmin / requireAdmin）。

export type AdminUser = {
  id: number;
  email: string;
  nickname: string;
  role: "user" | "admin";
  isActive: boolean;
  /** 進行中（matched）の取引の件数。無効化すると、これらはキャンセルされる */
  activeTradeCount: number;
  createdAt: string;
};

export type AdminFailure = {
  ok: false;
  status: 400 | 404 | 409;
  error: string;
};

/** 管理画面向けのユーザー一覧（メールアドレスを含むので管理者にだけ返すこと） */
export async function listAdminUsers(): Promise<AdminUser[]> {
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      nickname: users.nickname,
      role: users.role,
      isActive: users.isActive,
      // 単一テーブルの select では列名の表を省略されるので、サブクエリ内は表名つきの文字列で書く
      activeTradeCount: sql<number>`(select count(*)::int from trades where trades.status = 'matched' and (trades.owner_id = users.id or trades.requester_id = users.id))`,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(asc(users.id));
  return rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
  }));
}

export const ADMIN_DISABLE_CANCEL_REASON =
  "管理者によりアカウントが無効化されたため";

/**
 * アカウントの無効化・再有効化。自分自身は無効化できない（締め出し防止）。
 *
 * 無効化するときは、そのユーザーが関わる進行中（matched）の取引もまとめてキャンセルし、
 * 取引の対象だった出品を open に戻す（ログインできない相手を待たせ続けないため）。
 * 無効化したユーザー自身の出品は、一覧・詳細に出ないので見えないまま。再有効化すると再び表示されるが、
 * キャンセルした取引は戻らない。
 *
 * ロックの順番は recordTradeCheck と同じ「取引 → 出品」。ユーザーの更新後にもう一度
 * 条件付きUPDATEでキャンセルするので、ロック取得の間に成立した取引も取りこぼさない。
 */
export async function setUserActive(
  actorId: number,
  targetId: number,
  isActive: boolean,
): Promise<
  { ok: true; isActive: boolean; cancelledTradeIds: number[] } | AdminFailure
> {
  if (targetId === actorId && !isActive) {
    return {
      ok: false,
      status: 400,
      error: "自分自身のアカウントは無効化できません",
    };
  }
  return db.transaction(async (tx) => {
    const activeTrade = and(
      eq(trades.status, "matched"),
      or(eq(trades.ownerId, targetId), eq(trades.requesterId, targetId)),
    );
    if (!isActive) {
      await tx
        .select({ id: trades.id })
        .from(trades)
        .where(activeTrade)
        .for("update");
    }

    const [row] = await tx
      .update(users)
      .set({ isActive })
      .where(eq(users.id, targetId))
      .returning({ isActive: users.isActive });
    if (!row) {
      return {
        ok: false as const,
        status: 404 as const,
        error: "ユーザーが見つかりません",
      };
    }
    if (isActive) {
      return {
        ok: true as const,
        isActive: row.isActive,
        cancelledTradeIds: [],
      };
    }

    const now = new Date();
    const cancelled = await tx
      .update(trades)
      .set({
        status: "cancelled",
        cancelReason: ADMIN_DISABLE_CANCEL_REASON,
        updatedAt: now,
      })
      .where(activeTrade)
      .returning({ id: trades.id, itemId: trades.itemId });
    if (cancelled.length > 0) {
      await tx
        .update(items)
        .set({ status: "open", updatedAt: now })
        .where(
          and(
            inArray(
              items.id,
              cancelled.map((trade) => trade.itemId),
            ),
            eq(items.status, "matched"),
          ),
        );
    }
    return {
      ok: true as const,
      isActive: row.isActive,
      cancelledTradeIds: cancelled.map((trade) => trade.id),
    };
  });
}

export const ADMIN_CANCEL_REASON = "管理者により出品が削除されたため";

/**
 * 出品の削除。物理削除はせず status を closed にする（取引から外部キーで参照されるため）。
 * 進行中（matched）の取引があれば cancelled にし、未対応（pending）の要望は declined（見送り）にする。
 *
 * ロックの順番は recordTradeCheck と同じ「取引 → 出品」にして、同時操作でのデッドロックを避ける。
 * 取引を先にロックしたあとで出品をロックし、その間に成立した取引も取りこぼさないよう、
 * 最後に条件付きUPDATEでまとめてキャンセルする。
 */
export async function closeItemAsAdmin(
  itemId: number,
): Promise<{ ok: true; cancelledTradeIds: number[] } | AdminFailure> {
  return db.transaction(async (tx) => {
    await tx
      .select({ id: trades.id })
      .from(trades)
      .where(and(eq(trades.itemId, itemId), eq(trades.status, "matched")))
      .for("update");

    const [item] = await tx
      .select({ status: items.status })
      .from(items)
      .where(eq(items.id, itemId))
      .limit(1)
      .for("update");
    if (!item) {
      return {
        ok: false as const,
        status: 404 as const,
        error: "出品が見つかりません",
      };
    }
    if (item.status === "closed") {
      return {
        ok: false as const,
        status: 409 as const,
        error: "この出品はすでに削除されています",
      };
    }

    const now = new Date();
    await tx
      .update(items)
      .set({ status: "closed", updatedAt: now })
      .where(eq(items.id, itemId));
    const cancelled = await tx
      .update(trades)
      .set({
        status: "cancelled",
        cancelReason: ADMIN_CANCEL_REASON,
        updatedAt: now,
      })
      .where(and(eq(trades.itemId, itemId), eq(trades.status, "matched")))
      .returning({ id: trades.id });
    await tx
      .update(offers)
      .set({ status: "declined", updatedAt: now })
      .where(and(eq(offers.itemId, itemId), eq(offers.status, "pending")));
    return {
      ok: true as const,
      cancelledTradeIds: cancelled.map((row) => row.id),
    };
  });
}

/** コメントの削除（コメントは他から参照されないので物理削除する） */
export async function deleteCommentAsAdmin(
  commentId: number,
): Promise<{ ok: true } | AdminFailure> {
  const deleted = await db
    .delete(comments)
    .where(eq(comments.id, commentId))
    .returning({ id: comments.id });
  if (deleted.length === 0) {
    return { ok: false, status: 404, error: "コメントが見つかりません" };
  }
  return { ok: true };
}
