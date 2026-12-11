# Googleアカウント連携の設定

1. CognitoのGoogle IdPで使うGoogle OAuthウェブクライアントに、既存のCognitoコールバックURLに加えて、対象環境のマイページURLを承認済みリダイレクトURIとして登録する。本番は `https://assertion-check.com/mypage`。
2. バックエンドに同じクライアントの `GOOGLE_LINK_CLIENT_ID`、`GOOGLE_LINK_CLIENT_SECRET`、登録した `GOOGLE_LINK_REDIRECT_URI` を設定する。クライアントシークレットはサーバーの機密設定で管理する。LambdaからGoogleのトークン交換・公開鍵エンドポイントとCognito APIに接続できることを確認する。
3. バックエンドの実行ロールに、対象ユーザープールに対する `cognito-idp:AdminGetUser` と `cognito-idp:AdminLinkProviderForUser` を付与する。API Gatewayで認証済みの `GET /api/users/me/google-link`、`POST /api/users/me/google-link/start`、`POST /api/users/me/google-link/finish` がバックエンドに届くことを確認する。
4. 対象ユーザープールのPre sign-up Lambdaの実行ロールに、同プールへの `cognito-idp:AdminGetUser` と `cognito-idp:ListUsers` を付与し、`google_pre_signup.py` を反映する。`GOOGLE_SIGNUP_ALLOWED_EMAILS` はアプリ側のGoogle新規登録制限。Google CloudのOAuthテストユーザー設定は、Google認証自体の制限として別途適用される。

本番反映前にテスト用の既存メールアカウントで、マイページからの連携とGoogleログイン画面からの案内をそれぞれ検証する。連携後にログアウトし、Googleだけでログインして、連携前と同じ分析履歴が表示されることを確認する。他のGoogleアカウントを選択した場合と、認証をキャンセルした場合も確認する。すでに別のCognitoユーザーとして登録されたGoogleアカウントのデータ統合はこの手順の対象外。
