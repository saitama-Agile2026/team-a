import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BrandHeader, KururiShell } from "@/components/kururi-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "ログイン | くるり" };

export default function LoginPage() {
  return (
    <KururiShell>
      <div className="mx-auto w-full max-w-lg px-4 py-8 sm:px-7">
        <BrandHeader hideNavigation />
        <section className="ui-panel mt-7" aria-labelledby="login-title">
          <h1 id="login-title" className="mb-6 text-center text-2xl font-black">
            ログイン
          </h1>
          <Suspense fallback={<p>ログインフォームを読み込んでいます…</p>}>
            <LoginForm />
          </Suspense>
          <p className="mt-4 text-center text-sm">
            アカウントをお持ちでない方は{" "}
            <Link href="/register" className="ui-back">
              新規登録
            </Link>
          </p>
        </section>
      </div>
    </KururiShell>
  );
}
