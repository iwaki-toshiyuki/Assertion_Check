import { Pool } from "pg";
import { getDbCredentials } from "./secrets.js";
import { getProductionDbSsl } from "./production-ssl.js";

// マイグレーション専用のDB接続を作成する
export async function createMigrationPool(): Promise<Pool> {
  const { username, password } = await getDbCredentials();

  const host = process.env.DB_HOST;
  const port = Number(process.env.DB_PORT ?? 5432);
  const database = process.env.DB_NAME;

  if (!host || !database) {
    throw new Error("DB_HOSTまたはDB_NAMEが設定されていません");
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("DB_PORTが不正です");
  }

  return new Pool({
    host,
    port,
    database,
    user: username,
    password,

    ssl: getProductionDbSsl(),

    // マイグレーションは単独実行するため、接続数を最小限にする
    max: 1,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
  });
}