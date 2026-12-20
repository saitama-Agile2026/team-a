import Image from "next/image";
import QRCode from "qrcode";
import { formatBackupCode } from "@/lib/auth/backup-codes";
import { formatSecretForDisplay, otpauthUri } from "@/lib/auth/totp";

type Props = {
  secret: string;
  account: string;
  backupCodes: string[];
};

/**
 * 認証アプリの設定手順（QRコード・バックアップコード）。初回設定と再設定で共通。
 * 共有秘密とバックアップコードは、この画面を表示した時点のものが有効になる（再読み込みで変わる）。
 */
export async function TotpSetupPanel({ secret, account, backupCodes }: Props) {
  const uri = otpauthUri({ secret, account, issuer: "くるり" });
  const qr = await QRCode.toDataURL(uri, {
    margin: 1,
    width: 224,
    errorCorrectionLevel: "M",
  });
  const codeText = backupCodes.map(formatBackupCode).join("\n");
  const downloadHref = `data:text/plain;charset=utf-8,${encodeURIComponent(
    `くるり バックアップコード\n（各コードは1回だけ使えます）\n\n${codeText}\n`,
  )}`;

  return (
    <div className="space-y-8">
      <section aria-labelledby="setup-step-qr" className="space-y-3">
        <h2 id="setup-step-qr" className="font-bold">
          1. 認証アプリでQRコードを読み取る
        </h2>
        <p className="text-sm text-muted-foreground">
          Google Authenticator、Microsoft Authenticator、1Password
          などの認証アプリを開き、アカウントの追加からQRコードを読み取ってください。
        </p>
        <div className="flex justify-center rounded-xl border bg-white p-3">
          <Image
            src={qr}
            alt="認証アプリに読み取らせるQRコード"
            width={224}
            height={224}
            unoptimized
          />
        </div>
        <details className="rounded-xl border p-3 text-sm">
          <summary className="cursor-pointer font-semibold">
            QRコードを読み取れないとき
          </summary>
          <p className="mt-2 text-muted-foreground">
            認証アプリで「キーを入力」を選び、次のキーを入力してください（時間ベース）。
          </p>
          <p className="mt-2 rounded-lg bg-muted p-3 font-mono tracking-wider break-all select-all">
            {formatSecretForDisplay(secret)}
          </p>
        </details>
      </section>

      <section aria-labelledby="setup-step-backup" className="space-y-3">
        <h2 id="setup-step-backup" className="font-bold">
          2. バックアップコードを保存する
        </h2>
        <p className="text-sm text-muted-foreground">
          スマホを失くしたときなど、認証アプリが使えないときに、各コードを1回だけ使ってログインできます。
          <strong className="text-foreground">
            このコードは今しか表示されません。
          </strong>
          画面を閉じる前に、必ず安全な場所に保存してください。
        </p>
        <ul className="grid grid-cols-2 gap-2 rounded-xl border bg-muted/50 p-4 font-mono text-sm tracking-wider">
          {backupCodes.map((code) => (
            <li key={code} className="select-all">
              {formatBackupCode(code)}
            </li>
          ))}
        </ul>
        <a
          href={downloadHref}
          download="kururi-backup-codes.txt"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4"
        >
          テキストファイルとして保存する
        </a>
      </section>
    </div>
  );
}
