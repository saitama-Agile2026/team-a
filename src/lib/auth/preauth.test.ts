import { describe, expect, test } from "bun:test";
import { decode, encode } from "next-auth/jwt";
import {
  createPreAuthToken,
  type PreAuthPayload,
  readPreAuthToken,
} from "./preauth";

const SECRET = "test-secret-for-preauth-tokens";
const mfa: PreAuthPayload = { stage: "mfa", uid: 5, redirectTo: "/items" };
const setup: PreAuthPayload = {
  stage: "setup",
  uid: 5,
  redirectTo: "/mypage",
  secret: "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP",
  backupCodes: ["ABCDE-FGHJK"],
};

describe("pre-auth token", () => {
  test("作ったトークンを読み戻せる（mfa / setup）", async () => {
    expect(
      await readPreAuthToken(await createPreAuthToken(mfa, SECRET), SECRET),
    ).toMatchObject(mfa);
    expect(
      await readPreAuthToken(await createPreAuthToken(setup, SECRET), SECRET),
    ).toMatchObject(setup);
  });

  test("別の秘密鍵・空・壊れたトークンは null", async () => {
    const token = await createPreAuthToken(mfa, SECRET);
    expect(await readPreAuthToken(token, "another-secret")).toBeNull();
    expect(await readPreAuthToken(undefined, SECRET)).toBeNull();
    expect(await readPreAuthToken("", SECRET)).toBeNull();
    expect(await readPreAuthToken(`${token}x`, SECRET)).toBeNull();
    expect(await readPreAuthToken("not-a-token", SECRET)).toBeNull();
  });

  test("ログインセッション用のトークンでは通らない（salt が違う）", async () => {
    const session = await encode({
      token: { stage: "mfa", uid: 5, redirectTo: "/items" },
      secret: SECRET,
      salt: "authjs.session-token",
    });
    expect(await readPreAuthToken(session, SECRET)).toBeNull();
  });

  test("形式が違う中身は null（ステージ不明・uid不正・setupで秘密なし）", async () => {
    const make = (token: Record<string, unknown>) =>
      encode({ token, secret: SECRET, salt: "kururi-mfa-preauth" });
    expect(
      await readPreAuthToken(
        await make({ stage: "admin", uid: 1, redirectTo: "/" }),
        SECRET,
      ),
    ).toBeNull();
    expect(
      await readPreAuthToken(
        await make({ stage: "mfa", uid: "1", redirectTo: "/" }),
        SECRET,
      ),
    ).toBeNull();
    expect(
      await readPreAuthToken(
        await make({ stage: "setup", uid: 1, redirectTo: "/" }),
        SECRET,
      ),
    ).toBeNull();
  });

  test("有効期限が切れたトークンは null", async () => {
    const expired = await encode({
      token: { ...mfa },
      secret: SECRET,
      salt: "kururi-mfa-preauth",
      maxAge: -60, // Auth.js の decode は15秒のクロック許容があるので余裕を持たせる
    });
    expect(await readPreAuthToken(expired, SECRET)).toBeNull();
    // decode 単体では期限切れで例外になることの確認（readPreAuthToken が握りつぶす前提）
    await expect(
      decode({ token: expired, secret: SECRET, salt: "kururi-mfa-preauth" }),
    ).rejects.toThrow();
  });
});
