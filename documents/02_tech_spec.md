# SIW物々交換所（仮） 技術定義書

対象読者：開発メンバー全員。実装前に全員が同じ構成を見れるようにするための定義書。

## 1. 結論（技術スタック）

| 領域 | 選定 | 理由 |
|---|---|---|
| フレームワーク | **Next.js (App Router) + TypeScript** | フロント／API(Route Handlers)が1プロジェクトで完結。Vercelデプロイと相性が良い |
| DB（開発） | **Neon（本番と同一DB、Pooled/Direct接続）** | 本番と完全に同一の環境にすることで環境差異による検証コストを無くす（2026年11月〜） |
| DB（本番） | **Neon（Serverless Postgres）** | 既定どおり |
| ORM | **Drizzle** | SQLに近い書き方で学習コストが低い。`drizzle-kit`でマイグレーション管理、Neonとの接続実績も多い |
| 画像保存 | **開発・本番共通: Neon Object Storage**（S3互換） | 常に自分のAPI（`/api/upload`）経由でアップロードし、サーバー側で`PutObject`する。ブラウザ側のコードは開発/本番で完全に同一（保存先の振り分け自体が不要）。画像用S3互換Dockerイメージ(MinIO)の配布が2026年9月頃から不安定になったため、DBと同様の理由でDockerに依存せず開発環境もNeon Object Storageに直結する方式にした。DBにはURLのみ保存（方針はproposalのまま） |
| 認証 | **Auth.js (NextAuth) Credentials Provider** | セッション管理はAuth.jsに任せる。学籍番号チェックはフロント（UX用）とサーバー（必須）の両方で同じ判定関数を使う。メール確認リンクは実装しない（なりすましリスクは管理者の無効化機能で対応）。**2段階認証(TOTP)は全員必須**で自前実装（Authenticatorアプリ＋バックアップコード、詳細は下記「2段階認証」） |
| バリデーション | **zod** | フォーム入力・API入力の型安全なチェックに使う |
| デプロイ | **Vercel**（Production / Preview） | 既定どおり |
| CI | **GitHub Actions**（lint / typecheck / build） | 4人以上での並行開発なので、マージ前の最低限の自動チェックを入れる |

> 認証・バリデーションのライブラリは後から変更しても大きな手戻りはないので、まずはこの構成で進めてOK。

## 2. 全体構成図

```mermaid
flowchart TB
    subgraph Client[ブラウザ]
        UI[Next.js フロント]
    end
    subgraph Vercel
        UI --> API[Next.js Route Handlers]
    end
    API --> DB[(PostgreSQL)]
    DB -.開発/本番共通.-> NeonDB[(Neon Postgres)]
    API --> Obj[(画像保存)]
    Obj -.開発/本番共通.-> NeonObj[(Neon Object Storage\nap-southeast-1)]
```

## 3. 環境変数一覧

DB・画像ストレージ接続は本番と共通（2026年11月〜、環境差異解消のため開発環境もNeon本番DB・Neon Object Storageに直結）。他の環境変数（`ALLOWED_EMAIL_DOMAIN`等）は引き続き開発用ダミー値を使う。Neonの接続文字列・`S3_PUBLIC_BASE_URL`はPM/Vercelの環境変数設定だけでなく、開発者の`.env.local`にも入る（受け渡しは安全な方法で行う）。

| 変数名 | 用途 | 開発時の値 | 本番時の値（PM/Vercelのみ） |
|---|---|---|---|
| `DATABASE_URL` | Drizzle(postgres-js)接続先 | Neonの接続文字列（Pooled） | Neonの接続文字列（Pooled） |
| `DATABASE_URL_UNPOOLED` | drizzle-kit（generate/migrate/studio）用 | Neonの接続文字列（Direct） | PMのみが保持（Direct） |
| `S3_PUBLIC_BASE_URL` | 保存した画像の公開URLのベース（読み取り専用・GETのみ） | 本番と共通の値 | 本番と共通の値 |
| `ALLOWED_EMAIL_DOMAIN` | 学内メールドメイン判定 | 検証用ダミー値（例: `example.local`） | 実際の学校ドメイン |
| `NEXTAUTH_SECRET` | Auth.jsセッション署名鍵 | 適当なダミー文字列でOK | 本番用ランダム値（厳重管理） |
| `NEXTAUTH_URL` | Auth.jsのベースURL | `http://localhost:3000` | 本番URL |
| `TOTP_ENCRYPTION_KEY` | 2段階認証の共有秘密の暗号化鍵（base64の32バイト） | PMから受け取る値（**本番と同じ**） | `openssl rand -base64 32`で生成（**全環境で同一**。変更すると全員の2段階認証が無効になる） |

画像アップロード機能（M2）本体が使う書き込み用の認証情報（`PutObject`用）はまだ発行していない。実装時に変数名も含めてPMから別途共有する。

`.env.example`はプレースホルダのみ。実際の値はPMから安全な方法（パスワードマネージャー等）で個別に受け取り、`.env.local`に設定する。`.env.local`はgitignore対象。

### `.env.local`（開発用）の例

```env
DATABASE_URL=postgresql://<user>:<password>@<project-id>-pooler.<region>.aws.neon.tech/<dbname>?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://<user>:<password>@<project-id>.<region>.aws.neon.tech/<dbname>?sslmode=require
S3_PUBLIC_BASE_URL=https://<branch-id>.storage.c-<n>.<region>.aws.neon.tech/<bucket-name>
ALLOWED_EMAIL_DOMAIN=example.local
NEXTAUTH_SECRET=dev-secret-anything
NEXTAUTH_URL=http://localhost:3000
TOTP_ENCRYPTION_KEY=<PMから受け取る値>
```

実際の値（上記の`<...>`部分）はPMから受け取る。`.env.example`にはこの形のプレースホルダのみコミットする（本番の秘密情報は含めない）。

### 2段階認証（TOTP）

全員必須。Auth.jsのCredentials（JWT）のまま、TOTP（RFC 6238）を自前で実装している。

```mermaid
sequenceDiagram
    participant U as ユーザー
    participant S as サーバー(Server Action)
    U->>S: ① メール＋パスワード
    S-->>U: 仮Cookie（暗号化・10分・/loginのみ）
    alt 初回（未登録）
        U->>S: ② QR/キーを登録し、アプリの6桁コードを入力
    else 登録済み
        U->>S: ② 6桁コード（またはバックアップコード）
    end
    S-->>U: コード検証後にのみセッション発行（mfa=true）
```

- ログイン用のProviderは`totp`のみ。パスワードだけでセッションを作れる経路は存在しない
- パスワード確認後〜コード確認までは、暗号化した短命Cookie（`kururi-mfa`）に状態を持つ。コードが通るまでセッションは発行しない
- 2段階認証導入前に発行されたセッション（`mfa`なし）はログアウト扱いになり、再ログイン＋登録が必要
- TOTPは SHA-1・6桁・30秒・前後1ステップ許容。同じコードの再利用はステップ番号の記録（`last_used_step`）で拒否
- 共有秘密はAES-256-GCMで暗号化して保存（鍵は`TOTP_ENCRYPTION_KEY`、AADにユーザーIDを含める）。バックアップコードは10個・HMAC-SHA256のハッシュで保存し、1回使うと失効
- 失敗は`login_attempts`に`totp:<ユーザーID>`で記録（5回失敗で15分ロック）
- 再登録（端末の機種変更等）は「マイページ → セキュリティ」から、現在のコードを確認してから行う
- **全バックアップコードを失った場合**は管理者機能を用意せず、PMがNeonで該当ユーザーの行を削除する：`DELETE FROM user_totp WHERE user_id = <ID>;`（バックアップコードは連動して削除され、次回ログイン時に再登録になる）

## 4. 学内限定チェック

[01_proposal.md](01_proposal.md)の判定ロジック（`siw`＋学籍番号`00`-`45`＋学校ドメイン）をそのまま使う。同じ判定関数をフロント（登録フォームの即時エラー表示用）とサーバー（API側の必須チェック）の両方から呼ぶ。フロントのチェックはUX向上のためで、実際の制限はサーバー側のみで担保する。

なりすまし登録（他人の学籍番号メールで先に登録される）リスクは、proposal記載どおり**管理者による無効化機能で対応**し、メール確認リンクは実装しない。

## 5. 画像アップロード（常に自分のAPI経由／開発・本番共通でNeon Object Storage）

画像用のS3互換Dockerイメージ（MinIO）は2026年9月頃からDocker Hub・quay.ioともに配布が不安定になり、再発の可能性もあるため、DBと同様の理由で**開発環境もDockerに依存せず直接Neon Object Storageに接続する**方式にした。また、開発/本番の手順差をブラウザ側に持たせないよう、**ブラウザは常に自分のAPI（`/api/upload`）に画像をPOSTする**設計にする（presigned URLでブラウザから直接ストレージにPUTする方式は採らない）。

```mermaid
sequenceDiagram
    participant B as ブラウザ
    participant API as /api/upload
    participant Store as Neon Object Storage

    B->>B: 画像を圧縮
    B->>API: POST（画像そのもの）
    API->>Store: PutObject（開発/本番共通）
    Store-->>API: 保存先URL
    API-->>B: URLを返す
```

- **ブラウザ側のコードは開発/本番で完全に同一**（常に`/api/upload`にPOSTするだけ）
- `src/lib/image-storage.ts`も環境分岐なしで`@aws-sdk/client-s3`の`PutObject`を直接呼ぶだけ（開発/本番で同じNeon Object Storageバケットに保存。presigned URLや直PUT用のCORS設定は不要）
- バケットの公開設定（`public_read`）はS3 APIではなく**Neonコンソール/API側**で行う（`PutBucketAcl`は未サポート）
- 既知の制限（Neon側）：バケット通知(SNS/SQS)なし、バージョニング/ライフサイクルは保存されるが効果なし。今回の用途（画像保存のみ）では影響しない
- 画像はVercelの関数を経由する（ブラウザ側で圧縮済みのため、1枚あたり数百KB〜1MB程度・最大3枚を想定。Vercelのデフォルトのリクエストボディ上限に余裕で収まる）
- DBと同じ単一バケットを開発/本番で共有するため、確認用にアップロードした画像も本番に残る。確認後は削除するか`[TEST]`等と分かる名前にする（DBの確認用データと同じ運用）

## 6. 開発〜本番のフロー

```mermaid
flowchart LR
    dev[ローカル開発\nNeon直結(Pooled)] --> pr[PR作成]
    pr --> preview[Vercel Preview Deploy]
    pr --> merge[mainにmerge]
    merge --> migrate[PMがdb:migrateで\n本番スキーマ反映]
    merge --> prod[Vercel Production]
    migrate --> neon[(Neon Production DB)]
    prod --> neon
```

### PR最終確認（開発環境も本番Neonに常時接続）について

**結論：今の規模（学内・小人数・無料枠）なら、このやり方で進めてOK。** 開発環境と本番環境の差異による検証コストが大きくなったため、2026年11月に「開発者個人が一時的に.envを差し替える」運用から「開発環境も常時本番Neonに接続する」運用に変更した。以下の4点は最初から徹底する。

1. `.env`・`.env.local` は必ず `.gitignore` に入れる（本番シークレットの誤コミット防止）
2. Drizzleのマイグレーション（スキーマ変更時に`drizzle-kit generate`で出るSQL）は必ずPRレビュー対象にする。本番DBに当てる前に内容を確認する
3. 本番DBに直接書き込む確認作業なので、確認用データは確認後に消す（または「テスト用」と分かるデータにする）運用ルールをPRテンプレートに書いておく
4. 開発者個人は`bun run db:migrate`を実行しない。本番への反映はPM（kihhiさん）のみが、PRマージ後に行う

**検討した代替案：** Neonは無料枠でも「ブランチ機能」でDBのクローンを作れるため、本番ブランチをコピーした検証用ブランチで確認する案も検討した。運用がシンプルになる一方、開発/検証環境と本番のブランチが分かれることで再び環境差異が生まれるため、**ブランチ機能は使わず、全開発者が単一の本番Neon DBに直結する方針に決定した**（上記①〜④のルール運用でリスクを抑える）。

## 7. ディレクトリ構成（初期）

```
siw-barter/
├─ drizzle/            # drizzle-kitが生成するマイグレーションSQL
├─ drizzle.config.ts
├─ src/
│  ├─ app/            # Next.js App Router（画面・API）
│  ├─ db/
│  │  └─ schema.ts    # Drizzleのテーブル定義
│  ├─ lib/            # auth, validation 等の共通処理
│  └─ components/
├─ .env.example
└─ 01_proposal.md, 02_tech_spec.md, 03_milestones.md
```

## 8. テーブル定義

[01_proposal.md](01_proposal.md) 内の「テーブル案」をそのまま採用。変更があれば本ドキュメントではなくproposal側を更新し、ここでは参照のみとする。

## 9. CSRF対策

**方針：SameSite Cookie＋Originヘッダー検証。CSRFトークンは使わない。**

当初の企画書では「SameSite Cookie＋トークン」としていたが、M4で実装に合わせて上記に確定した。

| 対象 | 対策 |
|---|---|
| セッションCookie（Auth.js） | Auth.jsの既定値（`SameSite=Lax`・`HttpOnly`・HTTPSでは`Secure`）をそのまま使う。別サイトからのPOSTにはCookieが付かない |
| 自作の書き込みAPI（`src/app/api/**` のPOST等） | 処理の先頭で`rejectCrossOrigin(request)`（[src/lib/same-origin.ts](../src/lib/same-origin.ts)）を呼ぶ。`Origin`ヘッダーが自サイト（`x-forwarded-proto`＋`host`）と一致しなければ403。`Origin`が無いリクエストも拒否する |
| Server Actions（`"use server"`） | Next.jsが`Origin`と`Host`を自動で照合するため追加対応なし |
| Auth.jsのエンドポイント（`/api/auth/**`） | Auth.js自身のCSRFトークンで保護される |

### トークン方式にしなかった理由

- 書き込みはすべて`fetch`からのJSON／multipart送信で、モダンブラウザは同一オリジンのPOSTにも`Origin`ヘッダーを付けるため、Origin照合で別サイトからの送信を確実に判別できる
- `SameSite=Lax`と組み合わせて二重に防げており、トークンの発行・埋め込み・検証を各画面に足すコストに見合わない
- 学内限定のサービスで、古いブラウザ（`Origin`を送らないもの）への対応は不要

### 新しく書き込みAPIを作るとき

POST／PUT／PATCH／DELETEのRoute Handlerでは、認証チェックより前に必ず以下を入れる。

```ts
const rejected = rejectCrossOrigin(request);
if (rejected) return rejected;
```

GETではデータを変更しないこと（GETはOrigin検証の対象外のため）。

### 管理者API（`/api/admin/**`）

管理者専用のAPIは、共通のチェック`authorizeAdmin(request)`（[src/lib/admin-api.ts](../src/lib/admin-api.ts)）を先頭で呼ぶ。順番は ①書き込みのOrigin照合（403）→ ②未ログイン（401）→ ③管理者でない（403）。権限はJWTではなくDBの最新の`role`・`is_active`で判定する。

| メソッド・パス | 内容 |
|---|---|
| `GET /api/admin/users` | ユーザー一覧（メールアドレス含む） |
| `PATCH /api/admin/users/:id` | `{ "isActive": boolean }` で無効化・再有効化（自分自身の無効化は400）。無効化すると進行中の取引もキャンセルし、`cancelledTradeIds` を返す |
| `DELETE /api/admin/items/:id` | 出品を`closed`にし、進行中の取引を`cancelled`、未対応の要望を`declined`にする |
| `DELETE /api/admin/comments/:id` | コメントの削除 |

運用手順（管理者権限の付与など）は [06_vercel_neon_setup.md](06_vercel_neon_setup.md) 7章。
