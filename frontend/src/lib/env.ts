export const env = {
  // Hono APIの接続先
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8787",

  // Amazon Cognitoの設定
  cognitoUserPoolId: process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID,
  cognitoDomain: process.env.NEXT_PUBLIC_COGNITO_DOMAIN,
  cognitoRedirectSignIn: process.env.NEXT_PUBLIC_COGNITO_REDIRECT_SIGN_IN,
  cognitoRedirectSignOut: process.env.NEXT_PUBLIC_COGNITO_REDIRECT_SIGN_OUT,
  cognitoClientId: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID,
};
