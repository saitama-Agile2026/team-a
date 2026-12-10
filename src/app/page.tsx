import Link from "next/link";
import { BrandHeader, KururiShell } from "@/components/kururi-shell";

export default function Home() {
  return (
    <KururiShell>
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-7">
        <BrandHeader hideNavigation />
        <section className="mt-8 rounded-3xl border border-[var(--line)] bg-[var(--soft)] px-5 py-12 text-center sm:mt-12 sm:px-10 sm:py-16">
          <h1 className="text-3xl leading-tight font-black sm:text-5xl">
            学内で、モノを交換しよう
          </h1>
          <p className="mx-auto mt-4 max-w-sm text-base leading-relaxed text-[var(--muted)]">
            教科書や日用品を出品し、SIWの仲間と手渡しで交換できます。
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/items" className="ui-button">
              出品を探す
            </Link>
            <Link href="/register" className="ui-button-secondary">
              新規登録
            </Link>
          </div>
          <p className="mt-4 text-sm text-[var(--muted)]">
            利用には学校メールアドレスでの登録が必要です。
          </p>
        </section>
        <div className="mt-4 flex flex-wrap justify-center gap-x-6">
          <Link href="/login" className="ui-back">
            ログイン
          </Link>
          <Link href="/mypage" className="ui-back">
            マイページ
          </Link>
        </div>
      </div>
    </KururiShell>
  );
}
