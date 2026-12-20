import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { comments, items, users } from "@/db/schema";
import { COMMENT_MAX_LENGTH } from "@/lib/validation/comment";

export type PublicComment = {
  id: number;
  body: string;
  createdAt: string;
  authorNickname: string;
};

export type ListCommentsResult =
  | { ok: true; comments: PublicComment[] }
  | { ok: false; status: 404 | 409; error: string };

export type PostCommentResult =
  | { ok: true; id: number }
  | { ok: false; status: 400 | 404 | 409; error: string };

const NOT_OPEN = "成立前のみコメントできます";
const NOT_FOUND = "出品が見つかりません";

/** 出品が open のときだけ、公開コメントを古い順で返す（無効化ユーザーのコメントを除く） */
export async function listItemComments(
  itemId: number,
): Promise<ListCommentsResult> {
  const [item] = await db
    .select({ status: items.status })
    .from(items)
    .innerJoin(users, eq(users.id, items.ownerId))
    // 無効化されたユーザーの出品は、一覧・詳細と同じく存在しないものとして扱う
    .where(and(eq(items.id, itemId), eq(users.isActive, true)))
    .limit(1);
  if (!item) return { ok: false, status: 404, error: NOT_FOUND };
  if (item.status !== "open") {
    return { ok: false, status: 409, error: NOT_OPEN };
  }

  const rows = await db
    .select({
      id: comments.id,
      body: comments.body,
      createdAt: comments.createdAt,
      authorNickname: users.nickname,
    })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.userId))
    // 無効化されたユーザーのコメントは、管理者の対応として非表示にする
    .where(and(eq(comments.itemId, itemId), eq(users.isActive, true)))
    .orderBy(asc(comments.createdAt), asc(comments.id));

  return {
    ok: true,
    comments: rows.map((row) => ({
      id: row.id,
      body: row.body,
      createdAt: row.createdAt.toISOString(),
      authorNickname: row.authorNickname,
    })),
  };
}

/** ログイン済みユーザーのコメントを、出品が open のときだけ保存する */
export async function postItemComment(
  itemId: number,
  userId: number,
  body: string,
): Promise<PostCommentResult> {
  const trimmed = body.trim();
  if (!trimmed || trimmed.length > COMMENT_MAX_LENGTH) {
    return { ok: false, status: 400, error: "コメントを入力してください" };
  }

  try {
    const createdId = await db.transaction(async (tx) => {
      const [item] = await tx
        .select({ status: items.status, ownerId: items.ownerId })
        .from(items)
        .where(eq(items.id, itemId))
        .limit(1)
        .for("update");
      if (!item) throw new CommentActionError(404, NOT_FOUND);
      const [owner] = await tx
        .select({ isActive: users.isActive })
        .from(users)
        .where(eq(users.id, item.ownerId))
        .limit(1);
      if (!owner?.isActive) throw new CommentActionError(404, NOT_FOUND);
      if (item.status !== "open") throw new CommentActionError(409, NOT_OPEN);

      const [created] = await tx
        .insert(comments)
        .values({ itemId, userId, body: trimmed })
        .returning({ id: comments.id });
      if (!created) throw new Error("comment insert returned no row");
      return created.id;
    });
    return { ok: true, id: createdId };
  } catch (error) {
    if (error instanceof CommentActionError) {
      return { ok: false, status: error.status, error: error.message };
    }
    throw error;
  }
}

class CommentActionError extends Error {
  readonly status: 404 | 409;

  constructor(status: 404 | 409, message: string) {
    super(message);
    this.name = "CommentActionError";
    this.status = status;
  }
}
