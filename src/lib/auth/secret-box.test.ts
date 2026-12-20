import { describe, expect, test } from "bun:test";
import {
  decryptSecret,
  deriveKey,
  encryptSecret,
  parseEncryptionKey,
} from "./secret-box";

const key = Buffer.alloc(32, 7);

describe("secret-box", () => {
  test("暗号化して復号すると元に戻り、毎回ちがう暗号文になる", () => {
    const a = encryptSecret("JBSWY3DPEHPK3PXP", key, "user_totp:1");
    const b = encryptSecret("JBSWY3DPEHPK3PXP", key, "user_totp:1");
    expect(a).not.toBe(b);
    expect(a).not.toContain("JBSWY3DPEHPK3PXP");
    expect(decryptSecret(a, key, "user_totp:1")).toBe("JBSWY3DPEHPK3PXP");
  });

  test("鍵違い・AAD違い（別ユーザーへの差し替え）・改ざんは復号できない", () => {
    const token = encryptSecret("SECRET", key, "user_totp:1");
    expect(() =>
      decryptSecret(token, Buffer.alloc(32, 8), "user_totp:1"),
    ).toThrow();
    expect(() => decryptSecret(token, key, "user_totp:2")).toThrow();

    const [version, iv, encrypted, tag] = token.split(".");
    const flipped = Buffer.from(encrypted ?? "", "base64");
    flipped[0] = (flipped[0] ?? 0) ^ 1;
    expect(() =>
      decryptSecret(
        [version, iv, flipped.toString("base64"), tag].join("."),
        key,
        "user_totp:1",
      ),
    ).toThrow();
    expect(() => decryptSecret("garbage", key, "user_totp:1")).toThrow();
  });

  test("環境変数の鍵は base64 の32バイトだけ受け付ける", () => {
    const valid = Buffer.alloc(32, 3).toString("base64");
    expect(parseEncryptionKey(valid)).toEqual(Buffer.alloc(32, 3));
    expect(() => parseEncryptionKey(undefined)).toThrow("not set");
    expect(() => parseEncryptionKey("")).toThrow("not set");
    expect(() =>
      parseEncryptionKey(Buffer.alloc(16).toString("base64")),
    ).toThrow("32 bytes");
  });

  test("用途ごとに別の鍵が導出される", () => {
    expect(deriveKey(key, "backup-code")).toHaveLength(32);
    expect(deriveKey(key, "backup-code")).not.toEqual(deriveKey(key, "other"));
    expect(deriveKey(key, "backup-code")).not.toEqual(key);
  });
});
