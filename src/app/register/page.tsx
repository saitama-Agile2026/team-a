import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/page-container";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { getAllowedEmailDomain } from "@/lib/allowed-domain";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "会員登録" };

export default function RegisterPage() {
  const allowedDomain = getAllowedEmailDomain();

  return (
    <PageContainer size="sm" className="py-10 sm:py-14">
      <Card className="gap-6 py-6">
        <CardHeader className="text-center">
          <h1 className="text-2xl font-bold">会員登録</h1>
          <CardDescription>
            学校メールアドレス（@{allowedDomain}）で登録できます
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterForm allowedDomain={allowedDomain} />
        </CardContent>
      </Card>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        アカウントをお持ちの方は{" "}
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
        >
          ログイン
        </Link>
      </p>
    </PageContainer>
  );
}
