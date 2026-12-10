import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import {
  AdminGetUserCommand,
  AdminLinkProviderForUserCommand,
  CognitoIdentityProviderClient,
} from "@aws-sdk/client-cognito-identity-provider";
import { JwtVerifier } from "aws-jwt-verify";
import { Hono } from "hono";
import { z } from "zod";
import { env } from "../env";
import type { AuthEnv } from "../middleware/auth";

const googleLink = new Hono<AuthEnv>();
const cognito = new CognitoIdentityProviderClient({ region: env.cognitoRegion });
const pool = env.cognitoUserPoolId;
const clientId = process.env.GOOGLE_LINK_CLIENT_ID;
const secret = process.env.GOOGLE_LINK_CLIENT_SECRET;
const redirectUri = process.env.GOOGLE_LINK_REDIRECT_URI;
const google = clientId && JwtVerifier.create({
  issuer: "https://accounts.google.com",
  audience: clientId,
  jwksUri: "https://www.googleapis.com/oauth2/v3/certs",
});

const stateSchema = z.object({
  sub: z.string(),
  nonce: z.string(),
  expires: z.number(),
});
const callbackSchema = z.object({
  code: z.string().min(1).max(4096),
  state: z.string().max(1024),
});
const identitySchema = z.array(z.object({ providerName: z.string(), userId: z.string() }));

function sign(purpose: string, data: string) {
  return createHmac("sha256", secret!).update(purpose).update(":").update(data).digest("base64url");
}

// 署名・有効期限・ログイン中のCognitoユーザーを照合し、開始時と同じアカウントにだけ連携する。
function verifyState(state: string, sub: string) {
  const [data, signature, extra] = state.split(".");
  if (!data || !signature || extra !== undefined) return null;

  const expected = Buffer.from(sign("state", data));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  const payload = stateSchema.parse(JSON.parse(Buffer.from(data, "base64url").toString("utf8")));
  return payload.sub === sub && payload.expires > Date.now() ? payload : null;
}

async function getAccount(username: string | undefined, sub: string) {
  if (!pool || !username) throw new Error("Cognito account configuration is unavailable");
  const result = await cognito.send(new AdminGetUserCommand({ UserPoolId: pool, Username: username }));
  const attributes = Object.fromEntries(result.UserAttributes?.map(({ Name, Value }) => [Name, Value]) ?? []);
  if (!result.Enabled || attributes.sub !== sub) throw new Error("Cognito account is unavailable");
  const identities = attributes.identities ? identitySchema.parse(JSON.parse(attributes.identities)) : [];
  if (!result.Username) throw new Error("Cognito username is unavailable");
  return {
    username: result.Username,
    eligible: result.UserStatus === "CONFIRMED" && attributes.email_verified === "true" && Boolean(attributes.email),
    email: attributes.email?.trim().toLowerCase(),
    linked: identities.some(({ providerName }) => providerName === "Google"),
  };
}

googleLink.get("/", async (c) => {
  c.header("Cache-Control", "no-store");
  if (!clientId || !secret || !redirectUri) return c.json({ status: "disabled" });

  const account = await getAccount(c.get("cognitoUsername"), c.get("cognitoSub"));
  return c.json({ status: account.linked ? "linked" : account.eligible ? "available" : "ineligible" });
});

googleLink.post("/start", async (c) => {
  c.header("Cache-Control", "no-store");
  if (!clientId || !secret || !redirectUri) return c.json({ error: "Google連携は現在利用できません。" }, 503);

  const sub = c.get("cognitoSub");
  const account = await getAccount(c.get("cognitoUsername"), sub);
  if (account.linked || !account.eligible) return c.json({ error: "このアカウントは連携を開始できません。" }, 409);

  // nonceでGoogleのIDトークンを今回の認証に結び付け、PKCEで認可コードの横取りを防ぐ。
  const nonce = randomBytes(32).toString("base64url");
  const data = Buffer.from(JSON.stringify({ sub, nonce, expires: Date.now() + 10 * 60_000 })).toString("base64url");
  const state = `${data}.${sign("state", data)}`;
  const challenge = createHash("sha256").update(sign("pkce", state)).digest("base64url");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email",
    prompt: "select_account",
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();

  return c.json({ url: url.toString(), state });
});

googleLink.post("/finish", async (c) => {
  c.header("Cache-Control", "no-store");
  if (!clientId || !secret || !redirectUri || !google) return c.json({ error: "Google連携は現在利用できません。" }, 503);

  const input = callbackSchema.safeParse(await c.req.json().catch(() => null));
  const sub = c.get("cognitoSub");
  const state = input.success && verifyState(input.data.state, sub);
  if (!input.success || !state) return c.json({ error: "連携の有効期限が切れました。もう一度お試しください。" }, 400);

  const username = c.get("cognitoUsername");
  const account = await getAccount(username, sub);
  if (account.linked) return c.json({ status: "linked" });
  if (!account.eligible) return c.json({ error: "確認済みのメールアカウントでログインしてください。" }, 403);

  // 認可コードをサーバー側で交換し、OAuthクライアントシークレットをブラウザに渡さない。
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: secret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      code: input.data.code,
      code_verifier: sign("pkce", input.data.state),
    }),
    signal: AbortSignal.timeout(10_000),
  });

  const token = z.object({ id_token: z.string() }).safeParse(await response.json().catch(() => null));
  if (!response.ok || !token.success) return c.json({ error: "Googleの本人確認に失敗しました。連携をやり直してください。" }, 400);

  const claims = await google.verify(token.data.id_token).catch((error: unknown) => {
    console.warn("Google ID token verification failed", error instanceof Error ? error.constructor.name : "UnknownError");
    return null;
  });
  if (!claims?.sub || claims.nonce !== state.nonce) {
    return c.json({ error: "Googleの本人確認結果を検証できませんでした。連携をやり直してください。" }, 403);
  }

  const email = typeof claims.email === "string" ? claims.email.trim().toLowerCase() : "";
  // Googleがメールを管理するGmailとWorkspaceを対象にし、Cognito側の確認済みメールと照合する。
  const googleHostsEmail = email.endsWith("@gmail.com") || (typeof claims.hd === "string" && Boolean(claims.hd));
  if (claims.email_verified !== true || !googleHostsEmail) {
    return c.json({ error: "Google側で確認済みのGmailまたはGoogle Workspaceアカウントを選んでください。" }, 403);
  }
  if (email !== account.email) {
    return c.json({ error: "アプリにログイン中のメールアドレスと、Googleで選んだメールアドレスが一致しません。マイページ上部のメールアドレスを確認してください。" }, 403);
  }

  // 既存のCognitoユーザーにGoogleの識別子を紐づける。DBが参照する既存のsubは維持される。
  try {
    await cognito.send(new AdminLinkProviderForUserCommand({
      UserPoolId: pool,
      DestinationUser: { ProviderName: "Cognito", ProviderAttributeValue: account.username },
      SourceUser: { ProviderName: "Google", ProviderAttributeName: "Cognito_Subject", ProviderAttributeValue: claims.sub },
    }));
  } catch (error) {
    if (error instanceof Error && ["AliasExistsException", "InvalidParameterException"].includes(error.name)) {
      return c.json({ error: "このGoogleアカウントは連携できません。すでに別のアカウントで使われている場合は、お問い合わせください。" }, 409);
    }
    throw error;
  }

  return c.json({ status: "linked" });
});

export default googleLink;
