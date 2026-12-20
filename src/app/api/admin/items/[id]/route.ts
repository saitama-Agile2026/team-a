import { NextResponse } from "next/server";
import { closeItemAsAdmin } from "@/lib/admin";
import { adminJson, adminServerError, authorizeAdmin } from "@/lib/admin-api";
import { parseId } from "@/lib/validation/admin";

type RouteContext = { params: Promise<{ id: string }> };

/** 出品の削除（status を closed にし、進行中の取引があればキャンセルする） */
export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const admin = await authorizeAdmin(request);
    if (!admin.ok) return admin.response;

    const itemId = parseId((await params).id);
    if (itemId === null) {
      return NextResponse.json(
        { error: "出品が見つかりません" },
        { status: 404 },
      );
    }
    const result = await closeItemAsAdmin(itemId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return adminJson({
      id: itemId,
      status: "closed",
      cancelledTradeIds: result.cancelledTradeIds,
    });
  } catch {
    return adminServerError("delete item", "出品の削除に失敗しました");
  }
}
