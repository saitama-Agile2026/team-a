import { NextResponse } from "next/server";
import { setUserActive } from "@/lib/admin";
import { adminJson, adminServerError, authorizeAdmin } from "@/lib/admin-api";
import { parseId, setUserActiveSchema } from "@/lib/validation/admin";

type RouteContext = { params: Promise<{ id: string }> };

/** アカウントの無効化・再有効化。body: { "isActive": boolean }（自分自身は無効化不可） */
export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const admin = await authorizeAdmin(request);
    if (!admin.ok) return admin.response;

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
    const targetId = parseId((await params).id);
    if (targetId === null) {
      return NextResponse.json(
        { error: "ユーザーが見つかりません" },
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
    const parsed = setUserActiveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "isActiveはtrueかfalseで指定してください" },
        { status: 400 },
      );
    }

    const result = await setUserActive(
      admin.user.id,
      targetId,
      parsed.data.isActive,
    );
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return adminJson({
      id: targetId,
      isActive: result.isActive,
      cancelledTradeIds: result.cancelledTradeIds,
    });
  } catch {
    return adminServerError("update user", "アカウントの更新に失敗しました");
  }
}
