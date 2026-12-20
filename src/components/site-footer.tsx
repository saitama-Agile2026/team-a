import Link from "next/link";

/** 全ページ共通のフッター */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t bg-muted/40">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>くるり ｜ SIW学内物々交換</p>
        <nav aria-label="フッター">
          <Link
            href="/guidelines"
            className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline"
          >
            取引禁止物ガイドライン
          </Link>
        </nav>
      </div>
    </footer>
  );
}
