import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageContainer } from "@/components/page-container";
import { TotpSetupPanel } from "@/components/totp-setup-panel";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getPreAuth } from "@/lib/auth/preauth-cookie";
import { setupMfaAction } from "../mfa-actions";
import { MfaCodeForm } from "../mfa-form";

export const metadata: Metadata = { title: "2段階認証の設定" };

export default function SetupPage() {
  return (
    <PageContainer size="md" className="py-10 sm:py-14">
      <Suspense fallback={<output>読み込んでいます…</output>}>
        <Setup />
      </Suspense>
    </PageContainer>
  );
}

async function Setup() {
  const preAuth = await getPreAuth();
  if (!preAuth) redirect("/login?expired=1");
  if (preAuth.payload.stage !== "setup") redirect("/login/verify");
  const { uid, secret, backupCodes } = preAuth.payload;

  const [user] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, uid))
    .limit(1);
  if (!user) redirect("/login?expired=1");

  return (
    <>
      <Card className="gap-6 py-6">
        <CardHeader className="text-center">
          <h1 className="text-2xl font-bold">2段階認証の設定</h1>
          <CardDescription>
            安全のため、ログインにはパスワードに加えて認証アプリのコードが必要です。最初に1回だけ設定してください。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          <TotpSetupPanel
            secret={secret}
            account={user.email}
            backupCodes={backupCodes}
          />
          <section aria-labelledby="setup-step-code" className="space-y-3">
            <h2 id="setup-step-code" className="font-bold">
              3. 表示された6桁のコードを入力する
            </h2>
            <MfaCodeForm
              action={setupMfaAction}
              label="認証コード（6桁）"
              hint="コードは30秒ごとに変わります。認証アプリに表示されている最新のコードを入力してください。"
              submitLabel="設定を完了してログインする"
              pendingLabel="確認中…"
            />
          </section>
        </CardContent>
      </Card>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
        >
          最初からやり直す
        </Link>
      </p>
    </>
  );
}
