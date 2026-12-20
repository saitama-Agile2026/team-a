import { CredentialsSignin } from "next-auth";

export const RATE_LIMITED_CODE = "rate_limited";

/** ログイン試行回数の上限に達してロック中のときに authorize から投げる */
export class TooManyAttemptsError extends CredentialsSignin {
  code = RATE_LIMITED_CODE;
}

export const INVALID_CODE = "invalid_code";
export const MFA_EXPIRED_CODE = "mfa_expired";

/** 認証コードが違うときに authorize から投げる */
export class InvalidMfaCodeError extends CredentialsSignin {
  code = INVALID_CODE;
}

/** パスワード確認後のトークンが期限切れ・不正・ユーザー無効のときに authorize から投げる */
export class MfaExpiredError extends CredentialsSignin {
  code = MFA_EXPIRED_CODE;
}
