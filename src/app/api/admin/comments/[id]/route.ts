import { NextResponse } from "next/server";
import { deleteCommentAsAdmin } from "@/lib/admin";
import { adminJson, adminServerError, authorizeAdmin } from "@/lib/admin-api";
import { parseId } from "@/lib/validation/admin";

type RouteContext = { params: Promise<{ id: string }> };

/** コメントの削除 */
export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const admin = await authorizeAdmin(request);
    if (!admin.ok) return admin.response;

    const commentId = parseId((await params).id);
    if (commentId === null) {
      return NextResponse.json(
        { error: "コメントが見つかりません" },
        { status: 404 },
      );
    }
    const result = await deleteCommentAsAdmin(commentId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return adminJson({ id: commentId, deleted: true });
  } catch {
    return adminServerError("delete comment", "コメントの削除に失敗しました");
  }
}
