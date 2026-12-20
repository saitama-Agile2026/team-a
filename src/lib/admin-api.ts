import "server-only";
import { NextResponse } from "next/server";
import { type CurrentUser, getCurrentUser, hasRole } from "@/lib/auth/authz";
import { rejectCrossOrigin } from "@/lib/same-origin";

// 管理者API（/api/admin/*）の共通チェック。
// 順番は ①別サイトからの書き込みを拒否(403) → ②未ログイン(401) → ③管理者でない(403)。
// 権限はJWTではなくDBの最新状態（getCurrentUser）で判定する。

export type AdminAuthResult =
  | { ok: true; user: CurrentUser }
  | { ok: false; response: NextResponse };

export async function authorizeAdmin(
  request: Request,
): Promise<AdminAuthResult> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    const rejected = rejectCrossOrigin(request);
    if (rejected) return { ok: false, response: rejected };
  }
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "ログインしてください" },
        { status: 401 },
      ),
    };
  }
  if (!hasRole(user, "admin")) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "管理者のみ利用できます" },
        { status: 403 },
      ),
    };
  }
  return { ok: true, user };
}

export function adminJson(body: unknown, init?: { status?: number }) {
  return NextResponse.json(body, {
    status: init?.status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export function adminServerError(label: string, message: string) {
  console.error(`[admin] failed to ${label}`);
  return NextResponse.json({ error: message }, { status: 500 });
}
