import { CircleCheck, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import {
  BackLink,
  PageContainer,
  PageHeading,
} from "@/components/page-container";
import { TotpSetupPanel } from "@/components/totp-setup-panel";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/authz";
import { generateBackupCodes } from "@/lib/auth/backup-codes";
import { countUnusedBackupCodes, hasTotp } from "@/lib/auth/mfa";
import { createPreAuthToken } from "@/lib/auth/preauth";
import { generateTotpSecret } from "@/lib/auth/totp";
import { logoutAction } from "../actions";
import { ReenrollForm } from "./reenroll-form";

export const metadata: Metadata = { title: "セキュリティ" };

/** これ以下になったら、バックアップコードの再発行を促す */
const LOW_BACKUP_CODES = 3;

export default function SecurityPage({
  searchParams,
}: PageProps<"/mypage/security">) {
  return (
    <PageContainer size="md">
      <BackLink href="/mypage">マイページ</BackLink>
      <PageHeading
        title="セキュリティ"
        description="2段階認証（認証アプリ）の状態と設定を確認できます。"
      />
      <Suspense
        fallback={
          <output aria-label="読み込んでいます" className="block space-y-4">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </output>
        }
      >
        <Security searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

async function Security({
  searchParams,
}: Pick<PageProps<"/mypage/security">, "searchParams">) {
  const user = await requireUser();
  const { updated } = await searchParams;
  const [enrolled, remaining] = await Promise.all([
    hasTotp(user.id),
    countUnusedBackupCodes(user.id),
  ]);

  if (!enrolled) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive" className="border-destructive/30">
          <AlertDescription>
            2段階認証が未設定です。いちどログアウトして、ログインし直すと設定画面が表示されます。
          </AlertDescription>
        </Alert>
        <form action={logoutAction}>
          <Button type="submit" variant="outline">
            ログアウトする
          </Button>
        </form>
      </div>
    );
  }

  // 再設定用に、新しい共有秘密とバックアップコードをこの表示時点で作る。
  // 確定するまでDBには保存せず、暗号化したトークンとしてフォームに持たせる。
  const secret = generateTotpSecret();
  const backupCodes = generateBackupCodes();
  const setup = await createPreAuthToken(
    {
      stage: "setup",
      uid: user.id,
      redirectTo: "/mypage/security",
      secret,
      backupCodes,
    },
    requireAuthSecret(),
  );

  return (
    <div className="space-y-8">
      {updated === "1" ? (
        <Alert className="border-success/30 bg-success-soft text-success">
          <CircleCheck aria-hidden="true" />
          <AlertDescription className="text-success">
            認証アプリとバックアップコードを入れ替えました。新しいバックアップコードを保存したか、もう一度確認してください。
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="py-5">
        <CardContent className="space-y-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="size-6 text-success" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">2段階認証</p>
              <p className="text-sm text-muted-foreground">
                ログインのたびに、認証アプリのコードを確認しています。
              </p>
            </div>
            <Badge>有効</Badge>
          </div>
          <dl className="divide-y rounded-xl border text-sm">
            <div className="flex items-center justify-between gap-3 p-3">
              <dt className="font-semibold">未使用のバックアップコード</dt>
              <dd>
                <Badge
                  variant={
                    remaining <= LOW_BACKUP_CODES ? "destructive" : "secondary"
                  }
                >
                  残り{remaining}個
                </Badge>
              </dd>
            </div>
          </dl>
          {remaining <= LOW_BACKUP_CODES ? (
            <Alert variant="destructive" className="border-destructive/30">
              <AlertDescription>
                バックアップコードの残りが少なくなっています。下の手順で新しいコードを発行してください。
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      <section aria-labelledby="reenroll-heading" className="space-y-4">
        <div className="space-y-1">
          <h2 id="reenroll-heading" className="text-lg font-bold">
            認証アプリの再設定・バックアップコードの再発行
          </h2>
          <p className="text-sm text-muted-foreground">
            機種変更したときや、バックアップコードを使い切りそうなときに行います。入れ替えると、これまでの認証アプリとバックアップコードは使えなくなります。
            <strong className="text-foreground">
              このページを再読み込みするとQRコードとバックアップコードが変わります。
            </strong>
          </p>
        </div>
        <Card className="py-6">
          <CardContent className="space-y-8 px-4 sm:px-6">
            <TotpSetupPanel
              secret={secret}
              account={user.email}
              backupCodes={backupCodes}
            />
            <section aria-labelledby="reenroll-step-code" className="space-y-3">
              <h2 id="reenroll-step-code" className="font-bold">
                3. コードを入力して入れ替える
              </h2>
              <ReenrollForm setup={setup} />
            </section>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function requireAuthSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  return secret;
}
