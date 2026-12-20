"use server";

import { redirect } from "next/navigation";
import { CredentialsSignin } from "next-auth";
import { signIn } from "@/auth";
import {
  INVALID_CODE,
  MFA_EXPIRED_CODE,
  RATE_LIMITED_CODE,
} from "@/lib/auth/errors";
import { clearPreAuthCookie, getPreAuth } from "@/lib/auth/preauth-cookie";
import { EMAIL_LIMIT } from "@/lib/auth/rate-limit";
import { DEFAULT_AFTER_LOGIN, safeRedirectPath } from "@/lib/safe-redirect";

export type MfaState = { error?: string };

const EXPIRED_PATH = "/login?expired=1";

/** redirect() が投げる例外か（Server Action 内で握りつぶさないために判定する） */
function isRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}

/**
 * ログインの2段階目: 認証コードを確認して、ログインセッションを発行する。
 * 実際の検証は Auth.js の "totp" Provider（authorize → authorizeMfa）で行う。
 */
async function completeLogin(
  formData: FormData,
  expectedStage: "mfa" | "setup",
): Promise<MfaState> {
  const preAuth = await getPreAuth();
  if (!preAuth) redirect(EXPIRED_PATH);
  if (preAuth.payload.stage !== expectedStage) {
    redirect(
      preAuth.payload.stage === "setup" ? "/login/setup" : "/login/verify",
    );
  }

  const code = String(formData.get("code") ?? "").trim();
  if (!code) return { error: "認証コードを入力してください" };

  try {
    // 成功時は redirectTo へリダイレクトする（内部的に例外を投げるので握りつぶさない）
    await signIn("totp", {
      token: preAuth.token,
      code,
      redirectTo: safeRedirectPath(
        preAuth.payload.redirectTo,
        DEFAULT_AFTER_LOGIN,
      ),
    });
  } catch (error) {
    if (isRedirectError(error)) {
      await clearPreAuthCookie();
      throw error;
    }
    if (error instanceof CredentialsSignin) {
      if (error.code === MFA_EXPIRED_CODE) {
        await clearPreAuthCookie();
        redirect(EXPIRED_PATH);
      }
      if (error.code === RATE_LIMITED_CODE) {
        return {
          error: `認証コードの試行回数の上限に達しました。${EMAIL_LIMIT.lockMinutes}分ほど待ってから再度お試しください`,
        };
      }
      if (error.code === INVALID_CODE) {
        return {
          error:
            expectedStage === "setup"
              ? "認証コードが正しくありません。認証アプリに表示されている最新の6桁を入力してください"
              : "認証コードが正しくありません。認証アプリの最新の6桁か、バックアップコードを入力してください",
        };
      }
    }
    // 想定外の失敗。内容（コード等）はログに出さない
    console.error("[login] mfa failed");
    return { error: "ログインに失敗しました。時間をおいて再度お試しください" };
  }
  return {};
}

export async function verifyMfaAction(
  _prev: MfaState,
  formData: FormData,
): Promise<MfaState> {
  return completeLogin(formData, "mfa");
}

export async function setupMfaAction(
  _prev: MfaState,
  formData: FormData,
): Promise<MfaState> {
  return completeLogin(formData, "setup");
}
