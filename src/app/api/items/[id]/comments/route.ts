import { errorResponse } from "@/lib/api/error-response";
import { getCurrentUser } from "@/lib/auth/authz";
import { listItemComments, postItemComment } from "@/lib/comments/comments";
import { parsePositiveInt } from "@/lib/parse-id";
import { toFieldErrors } from "@/lib/validation/auth";
import { commentSchema } from "@/lib/validation/comment";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/** 公開コメント一覧。出品が open のときだけ返す */
export async function GET(_request: Request, context: RouteContext) {
  const itemId = await readItemId(context);
  if (itemId === null) {
    return errorResponse(400, { error: "指定が正しくありません" });
  }

  try {
    const result = await listItemComments(itemId);
    if (!result.ok) {
      return errorResponse(result.status, { error: result.error });
    }
    return Response.json({ comments: result.comments });
  } catch (error) {
    console.error(
      "[list-comments] failed",
      error instanceof Error ? error.name : "UnknownError",
    );
    return errorResponse(500, { error: "コメントの取得に失敗しました" });
  }
}

/** 公開コメントの投稿。ログイン済みで、出品が open のときだけ */
export async function POST(request: Request, context: RouteContext) {
  const itemId = await readItemId(context);
  if (itemId === null) {
    return errorResponse(400, { error: "指定が正しくありません" });
  }

  const user = await getCurrentUser();
  if (!user) {
    return errorResponse(401, { error: "ログインしてください" });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return errorResponse(400, { error: "リクエストの形式が正しくありません" });
  }

  const parsed = commentSchema.safeParse(json);
  if (!parsed.success) {
    return errorResponse(400, {
      error: "入力内容に誤りがあります",
      fieldErrors: toFieldErrors(parsed.error),
    });
  }

  try {
    const result = await postItemComment(itemId, user.id, parsed.data.body);
    if (!result.ok) {
      return errorResponse(result.status, { error: result.error });
    }
    return Response.json({ id: result.id }, { status: 201 });
  } catch (error) {
    console.error(
      "[post-comment] failed",
      error instanceof Error ? error.name : "UnknownError",
    );
    return errorResponse(500, { error: "コメントの投稿に失敗しました" });
  }
}

async function readItemId(context: RouteContext) {
  const { id } = await context.params;
  return parsePositiveInt(id);
}
