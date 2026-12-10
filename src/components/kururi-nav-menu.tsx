"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Props = {
  variant?: "default" | "soft";
};

const PRIMARY_ITEMS = [
  { href: "/items", label: "出品一覧" },
  { href: "/items/new", label: "出品する" },
  { href: "/mypage", label: "マイページ" },
] as const;

const MENU_ITEMS = [
  { href: "/", label: "トップ" },
  { href: "/login", label: "ログイン" },
  { href: "/register", label: "会員登録" },
  { href: "/guidelines", label: "取引禁止物" },
] as const;

export function KururiPrimaryNav() {
  const pathname = usePathname();
  return <KururiPrimaryLinks pathname={pathname} />;
}

export function KururiPrimaryLinks({ pathname }: { pathname?: string }) {
  const activeHref =
    pathname?.startsWith("/trades/") || pathname?.startsWith("/mypage/")
      ? "/mypage"
      : pathname?.startsWith("/items/") && pathname !== "/items/new"
        ? "/items"
        : pathname;

  return (
    <nav
      aria-label="主要ページ"
      className="col-span-full row-start-2 flex flex-wrap justify-center gap-1 border-t border-[var(--line)] pt-2 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:justify-self-end sm:border-0 sm:pt-0"
    >
      {PRIMARY_ITEMS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          prefetch={false}
          aria-current={
            activeHref === href
              ? pathname === href
                ? "page"
                : "location"
              : undefined
          }
          className="flex min-h-11 items-center rounded-xl px-2.5 text-sm font-bold text-[var(--text)] hover:bg-[var(--soft)] hover:underline aria-current:bg-[var(--soft)] aria-current:underline"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function KururiNavMenu({ variant = "default" }: Props) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="relative col-start-2 row-start-1 sm:col-start-3"
    >
      <button
        type="button"
        aria-label="メニュー"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`grid size-11 cursor-pointer place-items-center rounded-[12px] text-[18px] text-[var(--accent)] transition-colors ${
          variant === "soft"
            ? "bg-white/80 hover:bg-white"
            : "bg-[var(--soft)] hover:bg-[var(--line)]"
        }`}
      >
        ☰
      </button>

      {open && (
        <nav
          aria-label="ページ移動"
          className="absolute right-0 z-20 mt-2 w-44 overflow-hidden rounded-[16px] border border-[var(--line)] bg-white py-1.5 shadow-[0_12px_28px_rgba(28,49,64,0.14)]"
        >
          {MENU_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block px-4 py-2.5 text-[13px] font-bold text-[var(--text)] transition-colors hover:bg-[var(--soft)] hover:text-[var(--accent)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
