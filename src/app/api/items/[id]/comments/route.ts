import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/authz";
import { listItemComments, postItemComment } from "@/lib/comments";
import { toFieldErrors } from "@/lib/validation/auth";
import { commentSchema } from "@/lib/validation/comment";

type RouteContext = { params: Promise<{ id: string }> };

/** 公開コメント一覧。出品が open のときだけ返す */
export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "ログインしてください" },
        { status: 401 },
      );
    }
    const itemId = await readItemId(params);
    if (itemId === null) {
      return NextResponse.json(
        { error: "出品が見つかりません" },
        { status: 404 },
      );
    }
    const result = await listItemComments(itemId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return NextResponse.json(
      { comments: result.comments },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("[comments] failed to list comments");
    return NextResponse.json(
      { error: "コメントの取得に失敗しました" },
      { status: 500 },
    );
  }
}

/** 公開コメントの投稿。ログイン済みで、出品が open のときだけ */
export async function POST(request: Request, { params }: RouteContext) {
  const protocol =
    request.headers.get("x-forwarded-proto") ??
    new URL(request.url).protocol.replace(":", "");
  if (
    request.headers.get("origin") !==
    `${protocol}://${request.headers.get("host")}`
  ) {
    return NextResponse.json(
      { error: "送信元を確認できませんでした" },
      { status: 403 },
    );
  }
  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  ) {
    return NextResponse.json(
      { error: "JSON形式で送信してください" },
      { status: 415 },
    );
  }
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "ログインしてください" },
        { status: 401 },
      );
    }
    const itemId = await readItemId(params);
    if (itemId === null) {
      return NextResponse.json(
        { error: "出品が見つかりません" },
        { status: 404 },
      );
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "リクエストの形式が正しくありません" },
        { status: 400 },
      );
    }
    const parsed = commentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "入力内容を確認してください",
          fieldErrors: toFieldErrors(parsed.error),
        },
        { status: 400 },
      );
    }
    const result = await postItemComment(itemId, user.id, parsed.data.body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return NextResponse.json({ id: result.id }, { status: 201 });
  } catch {
    console.error("[comments] failed to post comment");
    return NextResponse.json(
      { error: "コメントの投稿に失敗しました" },
      { status: 500 },
    );
  }
}

async function readItemId(params: RouteContext["params"]) {
  const { id: value } = await params;
  const id = Number(value);
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(id) || id > 2147483647)
    return null;
  return id;
}
