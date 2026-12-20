"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/authz";
import { checkCurrentCode, replaceTotp } from "@/lib/auth/mfa";
import { readPreAuthToken } from "@/lib/auth/preauth";
import {
  EMAIL_LIMIT,
  isLocked,
  recordFailure,
  resetFailures,
  totpKey,
} from "@/lib/auth/rate-limit";

export type ReenrollState = { error?: string };

/**
 * 認証アプリの再設定（機種変更・バックアップコードの再発行）。
 * 本人確認として「いまの認証コード（またはバックアップコード）」と、
 * 「新しい認証アプリのコード」の両方が合っているときだけ入れ替える。
 */
export async function reenrollAction(
  _prev: ReenrollState,
  formData: FormData,
): Promise<ReenrollState> {
  const user = await requireUser();

  const current = String(formData.get("current") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim();
  const blob = String(formData.get("setup") ?? "");
  if (!current || !code) return { error: "2つのコードを入力してください" };

  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  const payload = await readPreAuthToken(blob, secret);
  // 自分用に発行した設定でなければ受け付けない
  if (!payload || payload.stage !== "setup" || payload.uid !== user.id) {
    return {
      error:
        "設定の有効期限が切れました。ページを再読み込みして、もう一度やり直してください",
    };
  }

  const key = totpKey(user.id);
  if (await isLocked([key])) {
    return {
      error: `認証コードの試行回数の上限に達しました。${EMAIL_LIMIT.lockMinutes}分ほど待ってから再度お試しください`,
    };
  }

  if (!(await checkCurrentCode(user.id, current))) {
    await recordFailure(key, EMAIL_LIMIT);
    return {
      error:
        "いまの認証コードが正しくありません。認証アプリの最新の6桁か、バックアップコードを入力してください",
    };
  }

  const replaced = await replaceTotp({
    userId: user.id,
    secret: payload.secret,
    backupCodes: payload.backupCodes,
    code,
  });
  if (!replaced) {
    await recordFailure(key, EMAIL_LIMIT);
    return {
      error:
        "新しい認証アプリのコードが正しくありません。表示されている最新の6桁を入力してください",
    };
  }

  await resetFailures(key);
  redirect("/mypage/security?updated=1");
}
