"use client";

import {
  BookOpen,
  LayoutGrid,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  User,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { logoutAction } from "@/app/mypage/actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";

type HeaderUser = { isAdmin: boolean } | null;

function isItemsActive(pathname: string) {
  return pathname !== "/items/new" && pathname.startsWith("/items");
}

function isMyPageActive(pathname: string) {
  return pathname.startsWith("/mypage") || pathname.startsWith("/trades");
}

export function SiteHeaderNav({ user }: { user: HeaderUser }) {
  const pathname = usePathname();

  // ログイン・登録画面（2段階認証の入力・設定を含む）ではロゴだけにして、操作をフォームに集中させる
  if (
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/register"
  ) {
    return (
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
        <BrandLogo />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <div className="flex h-16 items-center gap-3 lg:gap-6">
        <BrandLogo className="shrink-0" />
        {user ? (
          <>
            <HeaderSearch className="hidden max-w-xl flex-1 md:block" />
            <div className="ml-auto flex items-center gap-1">
              <nav
                aria-label="主要ページ"
                className="hidden items-center gap-1 md:flex"
              >
                <HeaderLink href="/items" active={isItemsActive(pathname)}>
                  出品一覧
                </HeaderLink>
                <Button asChild size="default" className="mx-1">
                  <Link href="/items/new">
                    <Plus aria-hidden="true" />
                    出品する
                  </Link>
                </Button>
              </nav>
              <Button
                asChild
                size="default"
                className="md:hidden"
                aria-label="出品する"
              >
                <Link href="/items/new">
                  <Plus aria-hidden="true" />
                  出品
                </Link>
              </Button>
              <UserMenu isAdmin={user.isAdmin} />
              <MobileMenu user={user} />
            </div>
          </>
        ) : (
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost">
              <Link href="/login">ログイン</Link>
            </Button>
            <Button asChild>
              <Link href="/register">新規登録</Link>
            </Button>
          </div>
        )}
      </div>
      {user ? <HeaderSearch className="pb-3 md:hidden" /> : null}
    </div>
  );
}

function HeaderLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-10 items-center rounded-lg px-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
        active && "bg-accent text-accent-foreground",
      )}
    >
      {children}
    </Link>
  );
}

/** キーワード検索（出品一覧へ GET で遷移する） */
function HeaderSearch({ className }: { className?: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // 一覧にいる間は、いまの検索語を入力欄に残す
  const q = pathname === "/items" ? (searchParams.get("q") ?? "") : "";

  return (
    <search className={className}>
      <form key={q} action="/items" method="get" className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          name="q"
          defaultValue={q}
          maxLength={100}
          placeholder="出品をキーワードで探す"
          aria-label="出品をキーワードで探す"
          className="rounded-full border-transparent bg-muted pl-10 shadow-none"
        />
      </form>
    </search>
  );
}

function UserMenu({ isAdmin }: { isAdmin: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="アカウントメニュー"
          className="hidden md:inline-flex"
        >
          <User aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem asChild className="min-h-10">
          <Link href="/mypage">
            <User aria-hidden="true" />
            マイページ
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="min-h-10">
          <Link href="/guidelines">
            <BookOpen aria-hidden="true" />
            取引禁止物ガイドライン
          </Link>
        </DropdownMenuItem>
        {isAdmin ? (
          <DropdownMenuItem asChild className="min-h-10">
            <Link href="/admin">
              <ShieldCheck aria-hidden="true" />
              管理画面
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <form action={logoutAction}>
          <DropdownMenuItem asChild className="min-h-10">
            <button type="submit" className="w-full cursor-pointer">
              <LogOut aria-hidden="true" />
              ログアウト
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileMenu({ user }: { user: NonNullable<HeaderUser> }) {
  const pathname = usePathname();
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="メニューを開く"
          className="md:hidden"
        >
          <Menu aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="gap-0">
        <SheetHeader className="border-b">
          <SheetTitle>メニュー</SheetTitle>
          <SheetDescription className="sr-only">
            ページの移動とログアウト
          </SheetDescription>
        </SheetHeader>
        <nav aria-label="メニュー" className="flex flex-col gap-1 p-3">
          <MobileLink href="/items" active={isItemsActive(pathname)}>
            <LayoutGrid aria-hidden="true" />
            出品一覧
          </MobileLink>
          <MobileLink href="/items/new" active={pathname === "/items/new"}>
            <Plus aria-hidden="true" />
            出品する
          </MobileLink>
          <MobileLink href="/mypage" active={isMyPageActive(pathname)}>
            <User aria-hidden="true" />
            マイページ
          </MobileLink>
          <MobileLink href="/guidelines" active={pathname === "/guidelines"}>
            <BookOpen aria-hidden="true" />
            取引禁止物ガイドライン
          </MobileLink>
          {user.isAdmin ? (
            <MobileLink href="/admin" active={pathname.startsWith("/admin")}>
              <ShieldCheck aria-hidden="true" />
              管理画面
            </MobileLink>
          ) : null}
        </nav>
        <form action={logoutAction} className="mt-auto border-t p-3">
          <Button type="submit" variant="outline" className="w-full">
            <LogOut aria-hidden="true" />
            ログアウト
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function MobileLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <SheetClose asChild>
      <Link
        href={href}
        prefetch={false}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-h-12 items-center gap-3 rounded-lg px-3 text-base font-semibold [&_svg]:size-5 [&_svg]:text-muted-foreground",
          active
            ? "bg-accent text-accent-foreground [&_svg]:text-accent-foreground"
            : "hover:bg-muted",
        )}
      >
        {children}
      </Link>
    </SheetClose>
  );
}
