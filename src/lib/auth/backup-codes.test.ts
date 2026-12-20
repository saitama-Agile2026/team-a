import { describe, expect, test } from "bun:test";
import {
  BACKUP_CODE_COUNT,
  formatBackupCode,
  generateBackupCodes,
  hashBackupCode,
  isBackupCodeFormat,
  normalizeBackupCode,
} from "./backup-codes";

describe("バックアップコード", () => {
  test("既定で10個、すべて異なり、XXXXX-XXXXX の形式", () => {
    const codes = generateBackupCodes();
    expect(codes).toHaveLength(BACKUP_CODE_COUNT);
    expect(new Set(codes).size).toBe(BACKUP_CODE_COUNT);
    for (const code of codes) {
      expect(code).toMatch(/^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/);
      expect(isBackupCodeFormat(code)).toBe(true);
    }
  });

  test("正規化は大文字化して英数字以外を除く", () => {
    expect(normalizeBackupCode(" abcde-fghjk ")).toBe("ABCDEFGHJK");
    expect(formatBackupCode("abcdefghjk")).toBe("ABCDE-FGHJK");
  });

  test("形式の判定（長さ・紛らわしい文字の除外）", () => {
    expect(isBackupCodeFormat("ABCDE-FGHJK")).toBe(true);
    expect(isBackupCodeFormat("abcdefghjk")).toBe(true);
    expect(isBackupCodeFormat("ABCDE-FGHJ")).toBe(false);
    expect(isBackupCodeFormat("ABCDE-FGHJKL")).toBe(false);
    expect(isBackupCodeFormat("ABCDE-FGHI0")).toBe(false);
    expect(isBackupCodeFormat("123456")).toBe(false);
  });

  test("ハッシュは入力の表記ゆれに左右されず、鍵が違えば別の値になる", () => {
    const key = Buffer.alloc(32, 1);
    const hash = hashBackupCode("ABCDE-FGHJK", key);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashBackupCode("abcdefghjk", key)).toBe(hash);
    expect(hashBackupCode("ABCDE-FGHJK", Buffer.alloc(32, 2))).not.toBe(hash);
    expect(hashBackupCode("ABCDE-FGHJM", key)).not.toBe(hash);
  });
});
