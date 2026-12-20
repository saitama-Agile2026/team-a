import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { PageContainer, PageHeading } from "@/components/page-container";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { type AdminUser, listAdminUsers } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth/authz";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "ユーザー管理" };

const dateFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

export default function AdminUsersPage() {
  return (
    <PageContainer size="md">
      <PageHeading
        title="ユーザー管理"
        description="アカウントの確認と、無効化・再有効化ができます。メールアドレスは管理者にだけ表示されます。"
      />
      {/* セッションとDBはリクエスト時に読むため Suspense の内側に置く（Cache Components） */}
      <Suspense fallback={<UsersSkeleton />}>
        <Users />
      </Suspense>
    </PageContainer>
  );
}

function UsersSkeleton() {
  return (
    <output aria-label="ユーザーを読み込んでいます" className="block space-y-3">
      {["a", "b", "c", "d"].map((key) => (
        <Skeleton key={key} className="h-24 w-full rounded-xl" />
      ))}
    </output>
  );
}

async function Users() {
  // proxy.ts の楽観的チェックに加え、DBの最新状態で管理者かを確認する
  const admin = await requireAdmin();
  const users = await listAdminUsers();
  const inactiveCount = users.filter((user) => !user.isActive).length;

  return (
    <section aria-labelledby="users-heading" className="space-y-3">
      <h2 id="users-heading" className="text-sm text-muted-foreground">
        全{users.length}件（無効 {inactiveCount}件）
      </h2>
      <ul className="space-y-3">
        {users.map((user) => (
          <UserRow key={user.id} user={user} isSelf={user.id === admin.id} />
        ))}
      </ul>
    </section>
  );
}

function UserRow({ user, isSelf }: { user: AdminUser; isSelf: boolean }) {
  return (
    <li
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4",
        !user.isActive && "bg-muted/60",
      )}
    >
      <Avatar className="size-11" aria-hidden="true">
        <AvatarFallback className="bg-accent font-bold text-accent-foreground">
          {Array.from(user.nickname)[0]}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold break-all">{user.nickname}</p>
          {user.role === "admin" ? <Badge>管理者</Badge> : null}
          {user.isActive ? (
            <Badge variant="secondary">有効</Badge>
          ) : (
            <Badge variant="destructive">無効</Badge>
          )}
          {isSelf ? <Badge variant="outline">あなた</Badge> : null}
        </div>
        <p className="text-sm break-all text-muted-foreground">{user.email}</p>
        <p className="text-xs text-muted-foreground">
          登録日 {dateFormat.format(new Date(user.createdAt))} ・ ID {user.id}
        </p>
      </div>
      {isSelf ? null : user.isActive ? (
        <ConfirmActionButton
          label="無効化"
          ariaLabel={`${user.nickname}さんのアカウントを無効化`}
          title={`${user.nickname}さんのアカウントを無効化しますか？`}
          description={
            <p>
              ログインできなくなり、このユーザーのコメントと届いた要望は表示されなくなります（要望の承諾もできなくなります）。
              再有効化すれば元に戻せます。
            </p>
          }
          confirmLabel="無効化する"
          request={{
            url: `/api/admin/users/${user.id}`,
            method: "PATCH",
            body: { isActive: false },
          }}
        />
      ) : (
        <ConfirmActionButton
          label="再有効化"
          ariaLabel={`${user.nickname}さんのアカウントを再有効化`}
          title={`${user.nickname}さんのアカウントを再有効化しますか？`}
          description={
            <p>
              ログインできるようになり、このユーザーのコメントと要望も再び表示されます。
            </p>
          }
          confirmLabel="再有効化する"
          request={{
            url: `/api/admin/users/${user.id}`,
            method: "PATCH",
            body: { isActive: true },
          }}
        />
      )}
    </li>
  );
}
