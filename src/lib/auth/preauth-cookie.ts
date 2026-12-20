import "server-only";
import { cookies } from "next/headers";
import {
  createPreAuthToken,
  PREAUTH_MAX_AGE_SECONDS,
  type PreAuthPayload,
  readPreAuthToken,
} from "./preauth";

// ログインの途中状態（パスワード確認済み・2段階認証待ち）を入れるCookie。
// HttpOnly + SameSite=Lax、本番は Secure。/login 配下のページ・Server Action にだけ送られる。

export const PREAUTH_COOKIE = "kururi-mfa";
const PREAUTH_COOKIE_PATH = "/login";

function getAuthSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  return secret;
}

export async function setPreAuthCookie(payload: PreAuthPayload) {
  const token = await createPreAuthToken(payload, getAuthSecret());
  (await cookies()).set(PREAUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: PREAUTH_COOKIE_PATH,
    maxAge: PREAUTH_MAX_AGE_SECONDS,
  });
}

/** Cookie の生のトークン（Auth.js の signIn に渡す用）と、検証済みの中身 */
export async function getPreAuth(): Promise<{
  token: string;
  payload: PreAuthPayload;
} | null> {
  const token = (await cookies()).get(PREAUTH_COOKIE)?.value;
  const payload = await readPreAuthToken(token, getAuthSecret());
  return token && payload ? { token, payload } : null;
}

export async function clearPreAuthCookie() {
  (await cookies()).set(PREAUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: PREAUTH_COOKIE_PATH,
    maxAge: 0,
  });
}
