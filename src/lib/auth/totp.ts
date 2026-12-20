import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// TOTP（RFC 6238 / HOTP RFC 4226）。Google Authenticator 等の標準的な認証アプリと互換。
// SHA-1・6桁・30秒刻みが認証アプリの事実上の標準なので、この設定で固定する。

export const TOTP_DIGITS = 6;
export const TOTP_PERIOD_SECONDS = 30;
/** 端末の時計ずれを許容する幅（前後1ステップ＝±30秒） */
export const TOTP_WINDOW = 1;
const SECRET_BYTES = 20; // 160bit（RFC 4226 の推奨）

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

/** 空白・ハイフン・パディングを無視して復号する。不正な文字があれば例外 */
export function base32Decode(input: string): Uint8Array {
  const cleaned = input.replace(/[\s=-]/g, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of cleaned) {
    const index = BASE32_ALPHABET.indexOf(char);
    if (index === -1) throw new Error("invalid base32 character");
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Uint8Array.from(bytes);
}

/** 新しい共有秘密（Base32文字列）を作る */
export function generateTotpSecret(): string {
  return base32Encode(randomBytes(SECRET_BYTES));
}

/** HOTP（RFC 4226）。counter は 53bit 以内の整数 */
export function hotp(key: Uint8Array, counter: number): string {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac("sha1", key).update(message).digest();
  const offset = (digest[digest.length - 1] ?? 0) & 0x0f;
  const binary =
    (((digest[offset] ?? 0) & 0x7f) << 24) |
    (((digest[offset + 1] ?? 0) & 0xff) << 16) |
    (((digest[offset + 2] ?? 0) & 0xff) << 8) |
    ((digest[offset + 3] ?? 0) & 0xff);
  return String(binary % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, "0");
}

export function totpStep(nowMs: number = Date.now()): number {
  return Math.floor(nowMs / 1000 / TOTP_PERIOD_SECONDS);
}

/** ユーザーが入力した6桁コードの形式（空白は無視）。形式が違えば null */
export function normalizeTotpCode(input: string): string | null {
  const code = input.replace(/\s/g, "");
  return /^\d{6}$/.test(code) ? code : null;
}

type VerifyOptions = {
  nowMs?: number;
  /** 最後に受理したステップ。これ以前のステップは再利用（リプレイ）として拒否する */
  lastUsedStep?: number | null;
};

/**
 * TOTP コードを検証する。
 * 一致したステップ番号を返す（呼び出し側で「使用済み」として保存する）。不一致・再利用は null。
 */
export function verifyTotp(
  secret: string,
  input: string,
  options: VerifyOptions = {},
): number | null {
  const code = normalizeTotpCode(input);
  if (!code) return null;
  const key = base32Decode(secret);
  const current = totpStep(options.nowMs);
  const given = Buffer.from(code);

  let matched: number | null = null;
  // 一致した時点で打ち切らず、常に全ステップを比較する（処理時間から一致を推測されにくくする）
  for (let delta = -TOTP_WINDOW; delta <= TOTP_WINDOW; delta++) {
    const step = current + delta;
    const equal = timingSafeEqual(Buffer.from(hotp(key, step)), given);
    const reused = options.lastUsedStep != null && step <= options.lastUsedStep;
    if (equal && !reused && matched === null) matched = step;
  }
  return matched;
}

/** 認証アプリに登録するための otpauth:// URI（QRコードの中身） */
export function otpauthUri(params: {
  secret: string;
  account: string;
  issuer: string;
}): string {
  const label = `${encodeURIComponent(params.issuer)}:${encodeURIComponent(params.account)}`;
  const query = new URLSearchParams({
    secret: params.secret,
    issuer: params.issuer,
    algorithm: "SHA1",
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS),
  });
  return `otpauth://totp/${label}?${query.toString()}`;
}

/** 手入力しやすいよう4文字ごとに区切る（表示用） */
export function formatSecretForDisplay(secret: string): string {
  return secret.replace(/(.{4})/g, "$1 ").trim();
}
