# 開発状況・今後の予定

[README](../README.md)の「開発状況」を詳しくした進捗のチェックリストです。

## 現在の開発状況

MVPの主要機能およびAWS本番環境の構築・デプロイを完了しています。

### MVP機能

- [x] 開発環境の構築
- [x] Amazon Bedrockとの連携
- [x] アサーション分析API
- [x] 新規分析画面
- [x] 分析結果画面
- [x] Cognitoによるユーザー認証
- [x] PostgreSQLへのデータ保存
- [x] 分析履歴一覧・詳細
- [x] 分析履歴のページネーション
- [x] マイページ
- [x] アサーションの説明機能
- [x] 分析結果画面の統合
- [x] ユーザーごとの分析回数制限（1日10回）
- [x] 本日の残り分析可能回数の表示
- [x] レスポンシブ対応

### 本番環境

- [x] AWS初期設定・コスト管理
- [x] Railway PostgreSQLへの移行とLambdaからのTLS接続
- [x] Amazon Bedrock設定
- [x] Amazon Cognito本番環境構築
- [x] AWS Lambda・API Gateway構築
- [x] AWS Amplify Hosting構築
- [x] Amazon Route 53による独自ドメイン設定
- [x] Amazon CloudWatchによる監視設定
- [x] GitHub ActionsによるCI/CD構築
- [x] AWS本番環境へのデプロイ

## 今後の予定

- [ ] レビュー結果を踏まえた改善
- [ ] UI・UXの改善
- [x] 分析結果の可視化
- [ ] 追加機能の検討・実装
- [x] 利用規約・プライバシーポリシーの整備
