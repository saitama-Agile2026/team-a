import Link from "next/link";
import { BrandHeader, KururiShell } from "@/components/kururi-shell";

export default function ItemNotFound() {
  return (
    <KururiShell>
      <div className="px-7 pt-[23px] pb-8">
        <BrandHeader />
        <h1 className="mt-8 text-[23px] font-black tracking-[-0.04em] text-[var(--text)]">
          出品が見つかりません
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-[var(--muted)]">
          削除されたか、URLが間違っています。
        </p>
        <Link
          href="/"
          className="mt-6 inline-block text-[13px] font-extrabold text-[var(--accent)] hover:underline"
        >
          トップへ戻る
        </Link>
      </div>
    </KururiShell>
  );
}
