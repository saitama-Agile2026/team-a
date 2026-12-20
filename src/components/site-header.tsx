import { Suspense } from "react";
import { auth } from "@/auth";
import { BrandLogo } from "./brand-logo";
import { SiteHeaderNav } from "./site-header-nav";

/** 全ページ共通のヘッダー（ルートレイアウトに1つだけ置く） */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      {/* セッションはリクエスト時に読むため Suspense の内側に置く（Cache Components） */}
      <Suspense fallback={<HeaderFallback />}>
        <HeaderWithSession />
      </Suspense>
    </header>
  );
}

async function HeaderWithSession() {
  // ヘッダーの表示切り替えだけが目的なので、DBを見ないJWTの内容だけ使う。
  // 権限の本当の確認は各ページの requireUser / requireAdmin が行う。
  const session = await auth();
  const user = session?.user?.mfa
    ? { isAdmin: session.user.role === "admin" }
    : null;
  return <SiteHeaderNav user={user} />;
}

function HeaderFallback() {
  return (
    <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
      <BrandLogo />
    </div>
  );
}
