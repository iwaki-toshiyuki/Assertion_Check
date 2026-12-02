import { readFileSync } from "node:fs";
import { checkServerIdentity } from "node:tls";
import type { PoolConfig } from "pg";

export function getProductionDbSsl(): PoolConfig["ssl"] {
  const serverName = process.env.DB_TLS_SERVER_NAME?.trim();

  if (serverName) {
    return {
      ca: readFileSync("/var/task/certs/railway-root.crt", "utf8"),
      rejectUnauthorized: true,
      // TCPプロキシの接続先とは別に、PostgreSQLの証明書に記載された名前を検証する。
      checkServerIdentity: (_host, certificate) =>
        checkServerIdentity(serverName, certificate),
    };
  }

  return {
    ca: readFileSync("/var/task/certs/ap-northeast-1-bundle.pem", "utf8"),
    rejectUnauthorized: true,
  };
}
