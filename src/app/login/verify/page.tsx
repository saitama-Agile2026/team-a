import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageContainer } from "@/components/page-container";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { getPreAuth } from "@/lib/auth/preauth-cookie";
import { verifyMfaAction } from "../mfa-actions";
import { MfaCodeForm } from "../mfa-form";

export const metadata: Metadata = { title: "認証コードの入力" };

export default function VerifyPage() {
  return (
    <PageContainer size="sm" className="py-10 sm:py-14">
      <Suspense fallback={<output>読み込んでいます…</output>}>
        <Verify />
      </Suspense>
    </PageContainer>
  );
}

async function Verify() {
  const preAuth = await getPreAuth();
  if (!preAuth) redirect("/login?expired=1");
  if (preAuth.payload.stage === "setup") redirect("/login/setup");

  return (
    <>
      <Card className="gap-6 py-6">
        <CardHeader className="text-center">
          <h1 className="text-2xl font-bold">認証コードの入力</h1>
          <CardDescription>
            認証アプリに表示されている6桁のコードを入力してください
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MfaCodeForm
            action={verifyMfaAction}
            label="認証コード"
            hint="認証アプリが使えないときは、保存してあるバックアップコード（例：ABCDE-FGHJK）を1つ入力できます。"
            submitLabel="ログインする"
            pendingLabel="確認中…"
          />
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
