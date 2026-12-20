import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "node:crypto";

// TOTP の共有秘密をDBに暗号化して保存するための仕組み（AES-256-GCM）。
// 鍵は環境変数 TOTP_ENCRYPTION_KEY（base64の32バイト）。開発・本番は同じDBを使うので同じ鍵にする。
//
// 形式: v1.<iv>.<暗号文>.<認証タグ>（すべて base64）
// AAD（追加認証データ）にユーザーIDを入れ、別ユーザーの行に暗号文を差し替えても復号できないようにする。

const VERSION = "v1";
const KEY_BYTES = 32;

/** 環境変数の値（base64）を鍵に変換する。形式が不正なら例外 */
export function parseEncryptionKey(value: string | undefined): Buffer {
  if (!value) throw new Error("TOTP_ENCRYPTION_KEY is not set");
  const key = Buffer.from(value, "base64");
  if (key.length !== KEY_BYTES) {
    throw new Error(
      "TOTP_ENCRYPTION_KEY must be 32 bytes encoded as base64 (e.g. `openssl rand -base64 32`)",
    );
  }
  return key;
}

/** 用途ごとに鍵を分ける（同じ鍵を暗号化とHMACで使い回さない） */
export function deriveKey(masterKey: Buffer, purpose: string): Buffer {
  return createHmac("sha256", masterKey).update(`kururi:${purpose}`).digest();
}

export function encryptSecret(plain: string, key: Buffer, aad: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(aad));
  const encrypted = Buffer.concat([
    cipher.update(plain, "utf8"),
    cipher.final(),
  ]);
  return [
    VERSION,
    iv.toString("base64"),
    encrypted.toString("base64"),
    cipher.getAuthTag().toString("base64"),
  ].join(".");
}

/** 復号する。改ざん・鍵違い・AAD違いは例外 */
export function decryptSecret(token: string, key: Buffer, aad: string): string {
  const [version, iv, encrypted, tag] = token.split(".");
  if (version !== VERSION || !iv || !encrypted || !tag) {
    throw new Error("invalid encrypted secret");
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(iv, "base64"),
  );
  decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(encrypted, "base64")),
    decipher.final(),
  ]).toString("utf8");
}
