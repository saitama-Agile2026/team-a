import { decode, encode } from "next-auth/jwt";
import { z } from "zod";

// 「パスワードは合っているが、2段階認証が済んでいない」状態を表す短命のトークン。
//
// ログインセッション（Auth.js の JWT）は、2段階認証まで終わってから初めて発行する。
// それまでの間はこのトークン（暗号化＋署名したCookie）だけを持ち、これではどのページにも入れない。
// セッションと取り違えないよう、salt を分けている。

const SALT = "kururi-mfa-preauth";
export const PREAUTH_MAX_AGE_SECONDS = 10 * 60;

const payloadSchema = z.discriminatedUnion("stage", [
  // 2段階認証が設定済み: 認証コードを入力してもらう
  z.object({
    stage: z.literal("mfa"),
    uid: z.number().int().positive(),
    redirectTo: z.string(),
  }),
  // 未設定: 認証アプリの設定（共有秘密とバックアップコードをここに持つ）
  z.object({
    stage: z.literal("setup"),
    uid: z.number().int().positive(),
    redirectTo: z.string(),
    secret: z.string().min(16),
    backupCodes: z.array(z.string()).min(1),
  }),
]);

export type PreAuthPayload = z.infer<typeof payloadSchema>;

export async function createPreAuthToken(
  payload: PreAuthPayload,
  secret: string,
): Promise<string> {
  return encode({
    token: { ...payload },
    secret,
    salt: SALT,
    maxAge: PREAUTH_MAX_AGE_SECONDS,
  });
}

/** 署名・有効期限・形式を確認して中身を返す。1つでも違えば null */
export async function readPreAuthToken(
  token: string | undefined,
  secret: string,
): Promise<PreAuthPayload | null> {
  if (!token) return null;
  try {
    const decoded = await decode({ token, secret, salt: SALT });
    if (!decoded) return null;
    const parsed = payloadSchema.safeParse(decoded);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
