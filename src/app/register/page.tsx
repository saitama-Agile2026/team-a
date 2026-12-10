import type { Metadata } from "next";
import Link from "next/link";
import { BrandHeader, KururiShell } from "@/components/kururi-shell";
import { getAllowedEmailDomain } from "@/lib/allowed-domain";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "会員登録 | くるり" };

export default function RegisterPage() {
  const allowedDomain = getAllowedEmailDomain();

  return (
    <KururiShell>
      <div className="mx-auto w-full max-w-lg px-4 py-8 sm:px-7">
        <BrandHeader hideNavigation />
        <section className="ui-panel mt-7" aria-labelledby="register-title">
          <h1 id="register-title" className="text-center text-2xl font-black">
            会員登録
          </h1>
          <p className="mt-3 mb-6 text-center text-sm leading-relaxed text-[var(--muted)]">
            学校メールアドレス（@{allowedDomain}）を入力してください。
          </p>
          <RegisterForm allowedDomain={allowedDomain} />
          <p className="mt-4 text-center text-sm">
            アカウントをお持ちの方は{" "}
            <Link href="/login" className="ui-back">
              ログイン
            </Link>
          </p>
        </section>
      </div>
    </KururiShell>
  );
}
