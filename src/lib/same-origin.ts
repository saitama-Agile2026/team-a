import { NextResponse } from "next/server";

// CSRF対策（方針は documents/02_tech_spec.md「9. CSRF対策」）
//
// 書き込みAPI（POST等）の先頭で呼び、リクエストのOriginヘッダーが
// 自サイトと一致しない場合は拒否する。別サイトのフォームやfetchから
// ログイン中ユーザーのCookie付きで送られたリクエストを防ぐ。
// Originヘッダーが無いリクエストも拒否する（ブラウザは同一オリジンの
// fetch・フォーム送信のPOSTでもOriginを付けるため、正規の利用者は影響を受けない）。

/** リクエストのOriginが自サイト（プロトコル＋ホスト）と一致するか */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const protocol =
    request.headers.get("x-forwarded-proto") ??
    new URL(request.url).protocol.replace(":", "");
  return origin === `${protocol}://${request.headers.get("host")}`;
}

/** 別サイトからのリクエストなら403のレスポンスを、問題なければ null を返す */
export function rejectCrossOrigin(request: Request): NextResponse | null {
  if (isSameOrigin(request)) return null;
  return NextResponse.json(
    { error: "送信元を確認できませんでした" },
    { status: 403 },
  );
}
