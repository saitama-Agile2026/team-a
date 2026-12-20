import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import type { AuthenticatedUser } from "./authenticate";
import {
  InvalidMfaCodeError,
  MfaExpiredError,
  TooManyAttemptsError,
} from "./errors";
import { enrollTotp, verifyLoginCode } from "./mfa";
import { readPreAuthToken } from "./preauth";
import {
  EMAIL_LIMIT,
  isLocked,
  recordFailure,
  resetFailures,
  totpKey,
} from "./rate-limit";

/**
 * ログインの最終段階（Auth.js の "totp" Provider の authorize から呼ぶ）。
 * ログインセッションを発行してよいのは、ここで認証コードの確認まで終わったときだけ。
 *
 * - パスワード確認後に発行したトークンが有効で、ユーザーが有効か
 * - 認証コードの試行がロックされていないか
 * - コードが正しいか（設定済みならTOTP/バックアップコード、未設定なら新しい秘密から出たコード）
 */
export async function authorizeMfa(
  token: string,
  code: string,
): Promise<AuthenticatedUser> {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");

  const payload = await readPreAuthToken(token, secret);
  if (!payload) throw new MfaExpiredError();

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      nickname: users.nickname,
      role: users.role,
      isActive: users.isActive,
    })
    .from(users)
    .where(eq(users.id, payload.uid))
    .limit(1);
  if (!user || !user.isActive) throw new MfaExpiredError();

  const key = totpKey(user.id);
  if (await isLocked([key])) throw new TooManyAttemptsError();

  const ok =
    payload.stage === "mfa"
      ? await verifyLoginCode(user.id, code)
      : await enrollTotp({
          userId: user.id,
          secret: payload.secret,
          backupCodes: payload.backupCodes,
          code,
        });
  if (!ok) {
    await recordFailure(key, EMAIL_LIMIT);
    throw new InvalidMfaCodeError();
  }

  await resetFailures(key);
  return {
    id: String(user.id),
    email: user.email,
    name: user.nickname,
    role: user.role,
  };
}
