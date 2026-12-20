import { describe, expect, test } from "bun:test";
import {
  base32Decode,
  base32Encode,
  formatSecretForDisplay,
  generateTotpSecret,
  hotp,
  normalizeTotpCode,
  otpauthUri,
  TOTP_PERIOD_SECONDS,
  totpStep,
  verifyTotp,
} from "./totp";

// RFC 6238 付録B のテストベクタ（SHA-1、秘密 "12345678901234567890"、下6桁）
const RFC_KEY = new TextEncoder().encode("12345678901234567890");
const RFC_SECRET = base32Encode(RFC_KEY);

describe("base32", () => {
  test("RFC 4648 のテストベクタ", () => {
    const enc = (text: string) => base32Encode(new TextEncoder().encode(text));
    expect(enc("f")).toBe("MY");
    expect(enc("fo")).toBe("MZXQ");
    expect(enc("foo")).toBe("MZXW6");
    expect(enc("foob")).toBe("MZXW6YQ");
    expect(enc("fooba")).toBe("MZXW6YTB");
    expect(enc("foobar")).toBe("MZXW6YTBOI");
  });

  test("復号は往復で元に戻り、空白・ハイフン・小文字を無視する", () => {
    const bytes = Uint8Array.from([0, 1, 2, 250, 251, 252, 253, 254, 255]);
    expect(base32Decode(base32Encode(bytes))).toEqual(bytes);
    expect(base32Decode("mzxw 6ytb-oi")).toEqual(
      new TextEncoder().encode("foobar"),
    );
  });

  test("不正な文字は例外", () => {
    expect(() => base32Decode("AB1")).toThrow();
  });
});

describe("hotp / totp", () => {
  test("RFC 6238 のテストベクタと一致する", () => {
    const vectors: [number, string][] = [
      [59, "287082"],
      [1111111109, "081804"],
      [1111111111, "050471"],
      [1234567890, "005924"],
      [2000000000, "279037"],
      [20000000000, "353130"],
    ];
    for (const [seconds, expected] of vectors) {
      expect(hotp(RFC_KEY, totpStep(seconds * 1000))).toBe(expected);
    }
  });

  test("生成した共有秘密は Base32 の32文字（160bit）", () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(generateTotpSecret()).not.toBe(secret);
  });
});

describe("verifyTotp", () => {
  const nowMs = 1111111109 * 1000; // ステップ 37037036

  test("現在のコードは一致したステップ番号を返す", () => {
    expect(verifyTotp(RFC_SECRET, "081804", { nowMs })).toBe(totpStep(nowMs));
  });

  test("前後1ステップ（±30秒）は許容し、それ以上のずれは拒否する", () => {
    const code = (offsetSteps: number) =>
      hotp(RFC_KEY, totpStep(nowMs) + offsetSteps);
    expect(verifyTotp(RFC_SECRET, code(-1), { nowMs })).toBe(
      totpStep(nowMs) - 1,
    );
    expect(verifyTotp(RFC_SECRET, code(1), { nowMs })).toBe(
      totpStep(nowMs) + 1,
    );
    expect(verifyTotp(RFC_SECRET, code(-2), { nowMs })).toBeNull();
    expect(verifyTotp(RFC_SECRET, code(2), { nowMs })).toBeNull();
  });

  test("使用済みステップ以前のコードは再利用として拒否する", () => {
    const step = totpStep(nowMs);
    expect(
      verifyTotp(RFC_SECRET, "081804", { nowMs, lastUsedStep: step }),
    ).toBeNull();
    expect(
      verifyTotp(RFC_SECRET, "081804", { nowMs, lastUsedStep: step - 1 }),
    ).toBe(step);
    // 直前のステップのコードも、現在のステップが使用済みなら拒否
    const previous = hotp(RFC_KEY, step - 1);
    expect(
      verifyTotp(RFC_SECRET, previous, { nowMs, lastUsedStep: step }),
    ).toBeNull();
  });

  test("桁数・文字種が違う入力は拒否し、空白は無視する", () => {
    expect(verifyTotp(RFC_SECRET, "08180", { nowMs })).toBeNull();
    expect(verifyTotp(RFC_SECRET, "0818045", { nowMs })).toBeNull();
    expect(verifyTotp(RFC_SECRET, "08180a", { nowMs })).toBeNull();
    expect(verifyTotp(RFC_SECRET, "", { nowMs })).toBeNull();
    expect(verifyTotp(RFC_SECRET, "081 804", { nowMs })).toBe(totpStep(nowMs));
  });

  test("違うコードは拒否する", () => {
    expect(verifyTotp(RFC_SECRET, "000000", { nowMs })).toBeNull();
  });
});

describe("補助関数", () => {
  test("normalizeTotpCode は6桁の数字だけ受け付ける", () => {
    expect(normalizeTotpCode(" 123 456 ")).toBe("123456");
    expect(normalizeTotpCode("12345")).toBeNull();
    expect(normalizeTotpCode("ABCDE-FGHJK")).toBeNull();
  });

  test("otpauth URI にアカウント・発行者・設定が入る", () => {
    const uri = otpauthUri({
      secret: "JBSWY3DPEHPK3PXP",
      account: "siw24010001@example.local",
      issuer: "くるり",
    });
    const url = new URL(uri);
    expect(url.protocol).toBe("otpauth:");
    expect(url.host).toBe("totp");
    expect(decodeURIComponent(url.pathname)).toBe(
      "/くるり:siw24010001@example.local",
    );
    expect(url.searchParams.get("secret")).toBe("JBSWY3DPEHPK3PXP");
    expect(url.searchParams.get("issuer")).toBe("くるり");
    expect(url.searchParams.get("digits")).toBe("6");
    expect(url.searchParams.get("period")).toBe(String(TOTP_PERIOD_SECONDS));
  });

  test("表示用に4文字ごとに区切る", () => {
    expect(formatSecretForDisplay("ABCDEFGHIJKL")).toBe("ABCD EFGH IJKL");
  });
});
