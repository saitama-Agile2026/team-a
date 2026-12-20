"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthenticatedUser } from "@/lib/auth/authenticate";
import { generateBackupCodes } from "@/lib/auth/backup-codes";
import { TooManyAttemptsError } from "@/lib/auth/errors";
import { loginWithRateLimit } from "@/lib/auth/login";
import { hasTotp } from "@/lib/auth/mfa";
import { setPreAuthCookie } from "@/lib/auth/preauth-cookie";
import { EMAIL_LIMIT } from "@/lib/auth/rate-limit";
import { generateTotpSecret } from "@/lib/auth/totp";
import { DEFAULT_AFTER_LOGIN, safeRedirectPath } from "@/lib/safe-redirect";
import { loginSchema, toFieldErrors } from "@/lib/validation/auth";

export type LoginState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  email?: string;
};

/**
 * ログインの1段階目: メールアドレスとパスワードの確認。
 * ここではまだログインセッションを発行しない。成功したら「2段階認証待ち」のトークン（Cookie）を
 * 発行して、認証コードの入力画面（設定済み）か認証アプリの設定画面（未設定）へ進める。
 */
export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const redirectTo = safeRedirectPath(
    String(formData.get("callbackUrl") ?? ""),
    DEFAULT_AFTER_LOGIN,
  );

  const parsed = loginSchema.safeParse({ email, password });
  if (!parsed.success) {
    return { fieldErrors: toFieldErrors(parsed.error), email };
  }

  let user: AuthenticatedUser | null;
  try {
    user = await loginWithRateLimit(
      parsed.data.email,
      parsed.data.password,
      await headers(),
    );
  } catch (error) {
    if (error instanceof TooManyAttemptsError) {
      return {
        error: `ログイン試行回数の上限に達しました。${EMAIL_LIMIT.lockMinutes}分ほど待ってから再度お試しください`,
        email,
      };
    }
    throw error;
  }
  if (!user) {
    // どちらが間違っているかは教えない（アカウント存在確認の防止）
    return { error: "メールアドレスまたはパスワードが正しくありません", email };
  }

  const uid = Number(user.id);
  if (await hasTotp(uid)) {
    await setPreAuthCookie({ stage: "mfa", uid, redirectTo });
    redirect("/login/verify");
  }
  await setPreAuthCookie({
    stage: "setup",
    uid,
    redirectTo,
    secret: generateTotpSecret(),
    backupCodes: generateBackupCodes(),
  });
  redirect("/login/setup");
}
