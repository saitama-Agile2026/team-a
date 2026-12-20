import { ChevronRight, LogOut, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageContainer } from "@/components/page-container";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/authz";
import { getProfileActivityCounts } from "@/lib/profile-activity";
import { logoutAction } from "./actions";
import { ProfileActivity } from "./activity";

export const metadata: Metadata = { title: "マイページ" };

export default function MyPage() {
  return (
    <PageContainer size="md">
      {/* セッションはリクエスト時に読むため Suspense の内側に置く（Cache Components） */}
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile />
      </Suspense>
    </PageContainer>
  );
}

async function Profile() {
  // proxy.ts の楽観的チェックに加え、DBの最新状態（無効化など）をここで確認する
  const user = await requireUser();
  const counts = await getProfileActivityCounts(user.id);

  return (
    <div className="space-y-6">
      <h1 className="sr-only">マイページ</h1>
      <Card className="py-5">
        <CardContent className="flex items-center gap-4 px-4 sm:px-6">
          <Avatar className="size-16 text-2xl" aria-hidden="true">
            <AvatarFallback className="bg-accent font-bold text-accent-foreground">
              {Array.from(user.nickname)[0]}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate text-lg font-bold">{user.nickname} さん</p>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span>SIWメンバー ・ 学内限定公開</span>
              {user.role === "admin" ? <Badge>管理者</Badge> : null}
            </div>
          </div>
          <form action={logoutAction} className="shrink-0">
            <Button type="submit" variant="outline">
              <LogOut aria-hidden="true" />
              <span className="hidden sm:inline">ログアウト</span>
              <span className="sr-only sm:hidden">ログアウト</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <section aria-labelledby="activity-heading" className="space-y-3">
        <h2 id="activity-heading" className="text-lg font-bold">
          交換の活動
        </h2>
        <ProfileActivity counts={counts} />
      </section>

      <section aria-labelledby="security-heading" className="space-y-3">
        <h2 id="security-heading" className="text-lg font-bold">
          セキュリティ
        </h2>
        <Link
          href="/mypage/security"
          className="flex min-h-16 items-center gap-3 rounded-xl border bg-card px-4 py-3 font-semibold outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ShieldCheck
            className="size-5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1">2段階認証・バックアップコード</span>
          <ChevronRight
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </Link>
      </section>

      <section aria-labelledby="account-info-heading" className="space-y-3">
        <h2 id="account-info-heading" className="text-lg font-bold">
          アカウント情報
        </h2>
        <dl className="divide-y rounded-xl border text-sm">
          <div className="grid gap-1 p-4 sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted-foreground">ニックネーム</dt>
            <dd className="font-semibold break-words">{user.nickname}</dd>
          </div>
          <div className="grid gap-1 p-4 sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted-foreground">メールアドレス</dt>
            <dd className="min-w-0 font-semibold break-all">
              {user.email}
              <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                他のユーザーには表示されません
              </span>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <output
      aria-busy="true"
      aria-label="読み込み中"
      className="block space-y-6"
    >
      <Skeleton className="h-28 w-full rounded-xl" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    </output>
  );
}
