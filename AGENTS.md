# AGENTS.md

AIコーディングエージェント（Claude Code等）がこのリポジトリで作業する際のルール。
運用ルールの正本は [CONTRIBUTING.md](./CONTRIBUTING.md)。本ファイルはエージェント向けに実務の要点をまとめたもの。

## 絶対禁止事項

- **`main`への直接push・直接コミットは絶対禁止。** 必ず`main`からブランチを切り、PR経由でマージする。
- **`bun run db:migrate`（本番スキーマへの反映）はPM（kihhiさん）のみが実行する。** 他の開発者は`db:generate`でmigration SQLを生成しPRに含めるだけで、本番への反映は行わない。PRマージ後にPMが実行する。
- **`bun run db:studio`は閲覧専用。** UIからのデータ編集・削除は行わない。
- 確認用に作ったテストデータは、確認後に削除する（または`[TEST]`等と分かる形にする）。開発環境は本番Neonと同一DBのため、作成したデータはそのまま本番に残る。
- Neon接続文字列（特に`DATABASE_URL_UNPOOLED`）は、Slack等の平文・公開チャンネルに貼らず、安全な方法で個別に受け渡す。
- `.env` / `.env.local` 等の機密情報（DB接続文字列・S3キー・`NEXTAUTH_SECRET`等）をコミット・ログ出力・コード中への埋め込みをしない。

## 実行コマンド一覧

| コマンド               | 用途                                                                                    |
| ---------------------- | --------------------------------------------------------------------------------------- |
| `bun install`          | 依存パッケージインストール                                                              |
| `bun run dev`          | 開発サーバー起動（`localhost:3000`）                                                    |
| `bun run build`        | プロダクションビルド                                                                    |
| `bun run start`        | ビルド後の起動確認                                                                      |
| `bun run lint`         | Biomeによるlint（CIの`lint`ジョブも同コマンドを実行）                                   |
| `bun test`             | 単体テスト（`src/**/*.test.ts`、`bun:test`）。CIの`test`ジョブも同コマンドを実行        |
| `bun run format`       | Biomeによる自動整形                                                                     |
| `bunx next typegen`    | `.next/types`（`LayoutProps`等のグローバル型）を生成。型チェック前に未生成なら実行      |
| `bunx tsc --noEmit`    | 型チェック（専用scriptは未整備のため直接実行。CIの`typecheck`ジョブも同コマンドを実行） |
| `bun run db:generate`  | `src/db/schema.ts`からmigration SQL生成（`drizzle/`配下、git管理対象）                  |
| `bun run db:migrate`   | 生成済みmigration SQLをDBに反映                                                         |
| `bun run db:studio`    | Drizzle Studioでテーブル内容を確認（本番Neon、閲覧専用）                                |

テストはDB・環境変数に依存しない単体テスト（バリデーション・URL判定等の純粋な関数）のみ。統合・E2Eテストは未整備（後述）。

## 作業フロー（CONTRIBUTING.md準拠）

1. `main`から作業ブランチを作成（`git checkout main && git pull && git checkout -b <type>/<description>`）
2. ブランチ名は`<type>/<description>`形式。typeは `feat / fix / docs / style / refactor / perf / test / build / ci / chore` のいずれか（例: `fix/login-error`）
3. 作業・コミット
4. push後、PRを作成してユーザーに提示（ブランチ作成からPR作成まではエージェントが一括で実施してよい）
5. CI・レビュー運用は現状リポジトリの整備状況に合わせる（下記「CONTRIBUTING.mdとのギャップ」を参照）

作業前に必ず最新の[CONTRIBUTING.md](./CONTRIBUTING.md)の内容と齟齬がないか確認すること（ブランチ命名・コミット規約・レビュー要件は更新される可能性がある）。

## 開発環境と本番環境の違い

DB・画像保存（Neon Object Storage）は開発・本番ともに同一のNeonに接続する（環境差異による検証コストを無くすため、2026年11月に移行）。差は一部の環境変数（`NEXTAUTH_SECRET`・`ALLOWED_EMAIL_DOMAIN`等）のみ。

```mermaid
flowchart LR
    subgraph 開発環境
      D1[Neon: Pooled/Direct connection] --> D2[.env.local にNeon接続文字列・S3認証情報]
      D2 --> D3[画像もNeon Object Storageに直結]
    end
    subgraph 本番環境 Vercel
      P1[Neon: Pooled connection] --> P2[Vercel Environment Variables]
      P2 --> P3[画像もNeon Object Storageに直結]
    end
    D1 -.同一DB・同一バケット.- P1
```

| 項目                   | 開発                                         | 本番                          |
| ---------------------- | -------------------------------------------- | ----------------------------- |
| DB                     | Neon（本番と同一DB、Pooled/Direct接続）      | Neon（Pooled connection）     |
| 画像保存               | Neon Object Storage（本番と共通）            | Neon Object Storage（M2時）   |
| `DATABASE_URL`等       | `.env.local`にNeonの接続文字列（本番と同一） | Vercel Environment Variables  |
| `ALLOWED_EMAIL_DOMAIN` | `example.local`                              | 実際の学校ドメイン            |
| マイグレーション実行者 | 実行しない（`db:generate`のみ）              | PMのみ、PRマージ後に実行      |

コード生成・修正時はこの差分を前提にすること。本番固有の値（学校ドメイン等）をハードコードしない、環境によって差が出る設定は`process.env`経由で行う。

## 動作検証のルール

- `bun run dev`でNeon（Pooled接続）に対して動作確認する。確認用に作ったデータは本番に残るため、確認後に削除するか`[TEST]`等と分かる形にする。
- スキーマ変更を伴う変更は `bun run db:generate` でmigration SQLを生成しPRに含める（この時点でDBへの書き込みは発生しない）。本番への反映（`bun run db:migrate`）と`db:studio`での反映確認は、PRマージ後にPMが行う。
- **DDL（スキーマ変更の本番反映）はエージェント・開発者個人の作業範囲外。** PRに生成済みのmigration SQLを含めるところまでを行い、反映はPMに依頼する。通常のCRUD動作確認（ページ表示・API呼び出し等）は本番Neonに対して行ってよい。

## CONTRIBUTING.mdとのギャップ（現状）

- CI整備済み（[.github/workflows/ci.yml](./.github/workflows/ci.yml)）。PR作成・更新時に`lint`/`typecheck`/`test`/`build`の4チェックが自動実行される。失敗時のmainへのマージブロックはruleset `main-protection`のrequired_status_checksで強制（`test`をrequiredに加えるのはリポジトリ管理者の作業）。
- テストは`bun test`（Bun組み込みのテストランナー）で整備済み。ただしDB・環境変数に依存しない単体テストのみで、CONTRIBUTING.mdが謳う「テストカバレッジ80%以上・統合/E2Eテスト・セキュリティスキャン」は未実装。
- 新しく純粋な関数（バリデーション・判定ロジック等）を追加したときは、同じディレクトリに`*.test.ts`を置く。本番Neonに書き込むテストは書かない（開発DB＝本番DBのため）。
- 統合/E2Eテストやカバレッジ計測を追加した時点で、ci.ymlと本セクションを再度更新すること。

## その他の注意

- `/health`ページ（[src/app/health/page.tsx](./src/app/health/page.tsx)）はDB接続エラーの内容がそのまま表示される検証用ページ。`bun run dev`では誰でも見られるが、本番（`next start`/Vercel）では`requireAdmin`で管理者限定にしている。この制限を外さないこと。
- `S3_PUBLIC_BASE_URL`（画像ストレージの公開URL、読み取り専用）は開発・本番共通でNeon Object Storageに接続する。画像アップロード機能(M2)本体が使う書き込み用の認証情報はまだ無く、実装時に別途PMから共有される。
