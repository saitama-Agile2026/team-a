import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageContainer } from "@/components/page-container";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "ログイン" };

export default function LoginPage() {
  return (
    <PageContainer size="sm" className="py-10 sm:py-14">
      <Card className="gap-6 py-6">
        <CardHeader className="text-center">
          <h1 className="text-2xl font-bold">ログイン</h1>
          <CardDescription>
            学校のメールアドレスでログインします
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense
            fallback={<output>ログインフォームを読み込んでいます…</output>}
          >
            <LoginForm />
          </Suspense>
        </CardContent>
      </Card>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        アカウントをお持ちでない方は{" "}
        <Link
          href="/register"
          className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
        >
          新規登録
        </Link>
      </p>
    </PageContainer>
  );
}
