# ローカル環境構築・開発手順

アサーションCheckをローカル環境で動かすための手順です。アプリの概要や構成は[README](../README.md)を参照してください。

## 1. 前提条件

以下の環境が必要です。

| 項目 | 内容 |
|---|---|
| Node.js | 24.22.1（`.nvmrc` で指定） |
| npm | パッケージ管理 |
| Docker / Docker Compose | ローカルPostgreSQLの起動 |
| AWSアカウント | Cognito・Bedrockの利用 |
| Amazon Cognito | ユーザー認証の設定 |
| Amazon Bedrock | Claude Haiku 4.5の利用権限 |

※ CognitoとBedrockはAWS上のサービスを利用するため、ローカル環境でもAWS側の設定が必要です。

## 2. リポジトリのクローン

```bash
git clone <リポジトリURL>
cd Assertion_Check
```

## 3. Node.jsのバージョン設定

本プロジェクトでは、Node.js 24.22.1を使用しています。

セキュリティ修正が適用されたNode.jsを使用するため、`.nvmrc`でバージョンを指定しています。

nvmを利用している場合、プロジェクトのルートディレクトリで以下を実行してください。

```bash
nvm install
nvm use
```

`.nvmrc`に記載されたNode.jsのバージョンが使用されます。

**バージョンの確認**

```bash
node -v
```

以下が表示されれば正常です。

```text
v24.22.1
```

## 4. パッケージのインストール

フロントエンドとバックエンドで、それぞれ依存パッケージをインストールします。

**フロントエンド**

```bash
cd frontend
npm ci
cd ..
```

**バックエンド**

```bash
cd backend
npm ci
cd ..
```

`npm ci` は、`package-lock.json` に基づいて依存パッケージをインストールするコマンドです。

## 5. 環境変数の設定

フロントエンドとバックエンドで、それぞれ環境変数を設定します。

| 設定ファイル | 用途 |
|---|---|
| `frontend/.env.local` | Cognitoの設定・API接続先など |
| `backend/.env` | DB接続情報・AWS関連の設定など |

### データベース接続設定

バックエンドでは、`backend/.env` にPostgreSQLの接続情報を設定します。

```env
DATABASE_URL=postgresql://<DB_USER>:<DB_PASSWORD>@127.0.0.1:5432/<DB_NAME>
```

※ 上記はローカル開発用の設定例です。実際の設定値はDocker Composeの設定と一致させてください。

### AWS関連の環境変数

本アプリでは、以下のAWSサービスを利用しています。

- Amazon Cognito：ユーザー認証
- Amazon Bedrock：AIによるアサーション分析

AWS環境は開発者が個別に管理しているため、認証情報や具体的な設定値は公開していません。

### 注意事項

- `.env` および `.env.local` はGit管理対象外としています。
- AWSアクセスキーなどの認証情報はGitHubに公開していません。
- Cognito・Bedrockを利用するには、AWS側の設定と適切な権限が必要です。

## 6. PostgreSQLの起動

ローカル開発では、Docker Composeを使用してPostgreSQL 17を起動します。

プロジェクトのルートディレクトリで実行してください。

```bash
docker compose up -d
```

**起動状態の確認**

```bash
docker compose ps
```

**PostgreSQLへの接続**

```bash
docker compose exec postgres psql -U assertion_user -d assertion_check
```

**テーブル一覧の確認**

PostgreSQLに接続した状態で実行します。

```sql
\dt
```

**ユーザー情報の確認**

```sql
SELECT id, username, created_at
FROM users;
```

**PostgreSQLから切断**

```text
\q
```

**PostgreSQLの停止**

```bash
docker compose down
```

※ `docker compose down` では、通常、永続化されたDBデータは削除されません。

※ `docker compose down -v` はボリュームも削除するため、DBデータを消したくない場合は実行しないでください。

## 7. Drizzle ORMのマイグレーション

データベース操作にはDrizzle ORMを使用し、マイグレーションはDrizzle Kitで管理しています。

以下のコマンドは、`backend` ディレクトリで実行してください。

**マイグレーションファイルの生成**

`schema.ts` を変更した場合に実行します。

```bash
npx drizzle-kit generate
```

**マイグレーションの適用**

```bash
npx drizzle-kit migrate
```

**マイグレーションの確認**

```bash
npx drizzle-kit check
```

※ 初回セットアップでは、リポジトリに含まれるマイグレーションファイルを適用するため、基本的には `migrate` を実行します。

## 8. バックエンドの起動

`backend` ディレクトリで実行します。

```bash
cd backend
npm run dev
```

バックエンドは以下のURLで起動します。

```text
http://localhost:8787
```

**ヘルスチェック**

別のターミナルで以下を実行します。

```bash
curl http://localhost:8787/health
```

正常な場合：

```json
{
  "status": "ok"
}
```

## 9. フロントエンドの起動

別のターミナルを開き、`frontend` ディレクトリで実行します。

```bash
cd frontend
npm run dev
```

ブラウザで以下にアクセスしてください。

```text
http://localhost:3000
```

## 10. 開発用コマンド

### フロントエンド

`frontend` ディレクトリで実行します。

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバーを起動し、初回準備済みの場合は自動テストも開始（「11. Playwrightによる自動テストの実行」参照） |
| `npm run dev:only` | 開発サーバーのみ起動 |
| `npm run lint` | ESLintによるコードチェック |
| `npm run type-check` | TypeScriptの型チェック |
| `npm run build` | 本番ビルド |

### バックエンド

`backend` ディレクトリで実行します。

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバー起動（ホットリロード） |
| `npm run lint` | ESLintによるコードチェック |
| `npm run type-check` | TypeScriptの型チェック |
| `npm run build` | Lambda用にバンドル |

## 11. Playwrightによる自動テストの実行

### 初回準備

Node.js 24とnpmを使用します。「5. 環境変数の設定」に沿って `frontend/.env.local` にCognitoとGoogleログインの設定を用意してください。
以下のコマンドはすべて**リポジトリのルート**で実行します。

```bash
npm ci --prefix backend
npm ci --prefix frontend
npm ci --prefix frontend/e2e/runner
npm run browser --prefix frontend/e2e/runner
```

「4. パッケージのインストール」で依存パッケージをインストール済みの場合は、最後の2行だけ実行します。ランナーの `npm ci` をやり直した場合は、ブラウザも再インストールしてください。

### 開発中に自動実行する

```bash
npm run dev --prefix frontend
```

開発サーバーの起動後に全件を実行します。その後は `frontend`、`backend/src`、`backend/drizzle` のソース変更を検知すると再実行します。停止するには `Ctrl+C` を押します。

### 1回だけ実行する

監視実行と同じレポートを使うため、先に監視を停止してください。ターミナルを2つ開き、1つ目で開発サーバーを起動します。

```bash
npm run dev:only --prefix frontend
```

2つ目でテストを実行します。既定の接続先は `http://localhost:3000/login` です。ポートが異なる場合は環境変数 `TEST_LOGIN_URL` にログイン画面のURLを指定します。

```bash
npm test --prefix frontend/e2e/runner
```

### 結果を確認する

ターミナルに成功・失敗件数が表示されます。直近の実行結果や失敗時のスクリーンショット、操作記録はHTMLレポートで確認できます。

```bash
npm run report --prefix frontend/e2e/runner
```

詳しくは[機能別のテスト内容と検証範囲](../frontend/e2e/README.md)を参照してください。
