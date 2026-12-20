import { createHmac, randomInt } from "node:crypto";

// バックアップコード（認証アプリが使えないときの救済手段）。1回使い切り。
// 紛らわしい文字（0/O、1/I）を除いた32文字から10文字を選ぶ（約50bit）。

export const BACKUP_CODE_COUNT = 10;
const CODE_LENGTH = 10;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** 保存・照合用に正規化する（大文字化し、英数字以外を除去） */
export function normalizeBackupCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** バックアップコードとして有効な形式か */
export function isBackupCodeFormat(input: string): boolean {
  const code = normalizeBackupCode(input);
  return (
    code.length === CODE_LENGTH &&
    [...code].every((char) => ALPHABET.includes(char))
  );
}

/** 表示用に「XXXXX-XXXXX」の形にする */
export function formatBackupCode(code: string): string {
  const normalized = normalizeBackupCode(code);
  return `${normalized.slice(0, 5)}-${normalized.slice(5)}`;
}

/** 新しいバックアップコードを必要な個数ぶん作る（表示用の形式） */
export function generateBackupCodes(count = BACKUP_CODE_COUNT): string[] {
  const codes = new Set<string>();
  while (codes.size < count) {
    let code = "";
    for (let i = 0; i < CODE_LENGTH; i++) {
      code += ALPHABET[randomInt(ALPHABET.length)];
    }
    codes.add(code);
  }
  return [...codes].map(formatBackupCode);
}

/**
 * DB保存用のハッシュ。サーバーの秘密鍵でHMACするので、DBだけが漏れても総当たりできない。
 * key は secret-box.ts の deriveKey("backup-code") で作る。
 */
export function hashBackupCode(code: string, key: Buffer): string {
  return createHmac("sha256", key)
    .update(normalizeBackupCode(code))
    .digest("hex");
}
