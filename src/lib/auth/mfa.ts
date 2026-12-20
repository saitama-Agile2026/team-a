import "server-only";
import { and, count, eq, isNull, lt, or } from "drizzle-orm";
import { db } from "@/db";
import { backupCodes, userTotp } from "@/db/schema";
import { hashBackupCode, isBackupCodeFormat } from "./backup-codes";
import {
  decryptSecret,
  deriveKey,
  encryptSecret,
  parseEncryptionKey,
} from "./secret-box";
import { normalizeTotpCode, verifyTotp } from "./totp";

// 2段階認証（TOTP）のDB操作。
// - 共有秘密は暗号化して user_totp に保存する
// - TOTP は「使用済みステップ」を記録して同じコードの再利用を拒否する
// - バックアップコードは1回使い切り（used_at を条件付きで更新して二重使用を防ぐ）

function masterKey(): Buffer {
  return parseEncryptionKey(process.env.TOTP_ENCRYPTION_KEY);
}

const secretAad = (userId: number) => `user_totp:${userId}`;
const codeKey = () => deriveKey(masterKey(), "backup-code");

/** 2段階認証を設定済みか */
export async function hasTotp(userId: number): Promise<boolean> {
  const [row] = await db
    .select({ userId: userTotp.userId })
    .from(userTotp)
    .where(eq(userTotp.userId, userId))
    .limit(1);
  return Boolean(row);
}

/** 未使用のバックアップコードの残り個数 */
export async function countUnusedBackupCodes(userId: number): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(backupCodes)
    .where(and(eq(backupCodes.userId, userId), isNull(backupCodes.usedAt)));
  return row?.value ?? 0;
}

/**
 * ログイン時の認証コード確認。TOTP（6桁）かバックアップコードのどちらかを受け付ける。
 * 成功したらそのコードを使用済みにする。
 */
export async function verifyLoginCode(
  userId: number,
  input: string,
): Promise<boolean> {
  const totpCode = normalizeTotpCode(input);
  if (totpCode) return consumeTotp(userId, totpCode);
  if (isBackupCodeFormat(input)) return consumeBackupCode(userId, input);
  return false;
}

async function consumeTotp(userId: number, code: string): Promise<boolean> {
  const [row] = await db
    .select({
      secretEncrypted: userTotp.secretEncrypted,
      lastUsedStep: userTotp.lastUsedStep,
    })
    .from(userTotp)
    .where(eq(userTotp.userId, userId))
    .limit(1);
  if (!row) return false;

  const secret = decryptSecret(
    row.secretEncrypted,
    masterKey(),
    secretAad(userId),
  );
  const step = verifyTotp(secret, code, { lastUsedStep: row.lastUsedStep });
  if (step === null) return false;

  // 同時に同じコードが送られても、片方だけが成功するよう条件付きで更新する
  const updated = await db
    .update(userTotp)
    .set({ lastUsedStep: step })
    .where(
      and(
        eq(userTotp.userId, userId),
        or(isNull(userTotp.lastUsedStep), lt(userTotp.lastUsedStep, step)),
      ),
    )
    .returning({ userId: userTotp.userId });
  return updated.length === 1;
}

async function consumeBackupCode(
  userId: number,
  input: string,
): Promise<boolean> {
  const updated = await db
    .update(backupCodes)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(backupCodes.userId, userId),
        eq(backupCodes.codeHash, hashBackupCode(input, codeKey())),
        isNull(backupCodes.usedAt),
      ),
    )
    .returning({ id: backupCodes.id });
  return updated.length === 1;
}

/**
 * 現在の認証コードが正しいかだけを確認する（使用済みにはしない）。
 * 認証アプリの再設定のように、すでにログイン済みの人に本人確認を重ねたいときに使う。
 */
export async function checkCurrentCode(
  userId: number,
  input: string,
): Promise<boolean> {
  const totpCode = normalizeTotpCode(input);
  if (totpCode) {
    const [row] = await db
      .select({
        secretEncrypted: userTotp.secretEncrypted,
        lastUsedStep: userTotp.lastUsedStep,
      })
      .from(userTotp)
      .where(eq(userTotp.userId, userId))
      .limit(1);
    if (!row) return false;
    const secret = decryptSecret(
      row.secretEncrypted,
      masterKey(),
      secretAad(userId),
    );
    return verifyTotp(secret, totpCode) !== null;
  }
  if (isBackupCodeFormat(input)) {
    const [row] = await db
      .select({ id: backupCodes.id })
      .from(backupCodes)
      .where(
        and(
          eq(backupCodes.userId, userId),
          eq(backupCodes.codeHash, hashBackupCode(input, codeKey())),
          isNull(backupCodes.usedAt),
        ),
      )
      .limit(1);
    return Boolean(row);
  }
  return false;
}

/**
 * 初回の設定を完了する。新しい共有秘密から出たコードが合っていれば、秘密とバックアップコードを保存する。
 * すでに設定済みの場合は何もせず false（古いトークンでの上書きを防ぐ）。
 */
export async function enrollTotp(params: {
  userId: number;
  secret: string;
  backupCodes: string[];
  code: string;
}): Promise<boolean> {
  const step = verifyTotp(params.secret, params.code);
  if (step === null) return false;

  const key = masterKey();
  return db.transaction(async (tx) => {
    const inserted = await tx
      .insert(userTotp)
      .values({
        userId: params.userId,
        secretEncrypted: encryptSecret(
          params.secret,
          key,
          secretAad(params.userId),
        ),
        lastUsedStep: step,
      })
      .onConflictDoNothing()
      .returning({ userId: userTotp.userId });
    if (inserted.length === 0) return false;

    await tx.insert(backupCodes).values(
      params.backupCodes.map((code) => ({
        userId: params.userId,
        codeHash: hashBackupCode(code, deriveKey(key, "backup-code")),
      })),
    );
    return true;
  });
}

/**
 * 認証アプリの再設定（機種変更・バックアップコードの再発行）。
 * 新しい共有秘密から出たコードが合っていれば、秘密とバックアップコードをまとめて入れ替える。
 * 古いバックアップコードはすべて無効になる。
 */
export async function replaceTotp(params: {
  userId: number;
  secret: string;
  backupCodes: string[];
  code: string;
}): Promise<boolean> {
  const step = verifyTotp(params.secret, params.code);
  if (step === null) return false;

  const key = masterKey();
  return db.transaction(async (tx) => {
    const updated = await tx
      .update(userTotp)
      .set({
        secretEncrypted: encryptSecret(
          params.secret,
          key,
          secretAad(params.userId),
        ),
        lastUsedStep: step,
        enabledAt: new Date(),
      })
      .where(eq(userTotp.userId, params.userId))
      .returning({ userId: userTotp.userId });
    if (updated.length === 0) return false;

    await tx.delete(backupCodes).where(eq(backupCodes.userId, params.userId));
    await tx.insert(backupCodes).values(
      params.backupCodes.map((code) => ({
        userId: params.userId,
        codeHash: hashBackupCode(code, deriveKey(key, "backup-code")),
      })),
    );
    return true;
  });
}
