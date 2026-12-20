import { listAdminUsers } from "@/lib/admin";
import { adminJson, adminServerError, authorizeAdmin } from "@/lib/admin-api";

/** ユーザー一覧（管理者のみ。メールアドレスを含む） */
export async function GET(request: Request) {
  try {
    const admin = await authorizeAdmin(request);
    if (!admin.ok) return admin.response;
    return adminJson({ users: await listAdminUsers() });
  } catch {
    return adminServerError("list users", "ユーザー一覧の取得に失敗しました");
  }
}
