import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import {
  KururiNavMenu,
  KururiPrimaryLinks,
  KururiPrimaryNav,
} from "./kururi-nav-menu";

type ShellProps = {
  children: ReactNode;
};

/** SIW くるり共通のアプリフレーム */
export function KururiShell({ children }: ShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-1 flex-col items-center bg-[var(--bg)] sm:bg-[var(--page-bg)] sm:px-[clamp(1rem,3vw,4rem)] sm:py-8">
      <main className="flex min-h-screen w-full max-w-5xl flex-1 flex-col bg-[var(--bg)] text-[var(--text)] sm:min-h-0 sm:rounded-3xl sm:border sm:border-[var(--line)] sm:shadow-sm">
        {children}
      </main>
    </div>
  );
}

type BrandHeaderProps = {
  variant?: "default" | "soft";
  hideNavigation?: boolean;
};

/** くるり共通のアプリバー */
export function BrandHeader({
  variant = "default",
  hideNavigation = false,
}: BrandHeaderProps) {
  return (
    <header
      className={
        hideNavigation
          ? "flex justify-center"
          : "grid grid-cols-[1fr_auto] items-center gap-2.5 sm:grid-cols-[1fr_auto_auto]"
      }
    >
      <Link
        href="/"
        className="inline-flex items-center justify-self-start text-[23px] font-black tracking-[-0.06em] text-[var(--accent)]"
      >
        <span
          aria-hidden="true"
          className="mr-2 inline-grid h-[35px] w-[35px] place-items-center rounded-[12px] bg-[var(--accent)] text-[20px] leading-none font-bold text-white"
        >
          ↔
        </span>
        くるり
      </Link>
      {!hideNavigation && (
        <>
          <Suspense fallback={<KururiPrimaryLinks />}>
            <KururiPrimaryNav />
          </Suspense>
          <KururiNavMenu variant={variant} />
        </>
      )}
    </header>
  );
}
