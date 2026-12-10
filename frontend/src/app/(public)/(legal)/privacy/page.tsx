import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "プライバシーポリシー | アサーションCheck",
  description: "アサーションCheckが取得する情報と、その利用・保存・外部サービスでの処理について。",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-10 leading-8 sm:py-14 [&>section]:rounded-xl [&>section]:border [&>section]:border-emerald-100 [&>section]:bg-white [&>section]:p-5 [&>section]:shadow-sm sm:[&>section]:p-6 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-emerald-950">
      <h1 className="text-3xl font-bold text-emerald-950">プライバシーポリシー</h1>
      <p>アサーションCheckの運営者は、サービスの提供にあたり、以下のとおり情報を取り扱います。</p>

      <section>
        <h2>取得する情報</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>メールアドレス、アプリ上の表示名、認証サービスが発行するユーザー識別子などのアカウント情報。</li>
          <li>Googleでの登録・ログイン時に提供されるGoogleアカウントの識別子、メールアドレスと確認状態、提供される範囲での基本プロフィール。Google連携時は、アカウントの識別子と確認済みメールアドレスを使います。</li>
          <li>利用者が入力した場面や対応、生成された分析結果、分析を利用した日時、エラー等の運用ログ。</li>
        </ul>
      </section>

      <section>
        <h2>利用目的</h2>
        <p>アカウントの登録・ログイン、本人確認とGoogle連携、分析結果の生成と履歴表示、利用回数の管理、障害対応や不正利用防止に利用します。Googleから取得した情報は、認証とアカウントの識別・連携に利用します。</p>
      </section>

      <section>
        <h2>保存と外部サービスでの処理</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>メールアドレスと認証情報、Googleとの連携情報はAmazon Cognitoで管理します。アプリのデータベースには、Cognitoの識別子、アプリ上の表示名、分析の入力・結果・利用履歴を保存します。</li>
          <li>データベースにはRailway PostgreSQLを使用します。入力した場面と対応は、分析結果を生成するためにAmazon Bedrockへ送信します。分析のリクエストには、アカウントのメールアドレスやGoogleの認証トークンを追加しません。</li>
          <li>サービスの配信や運用監視にAWSを利用し、エラーなどの運用情報はAmazon CloudWatchで管理します。</li>
        </ul>
      </section>

      <section>
        <h2>履歴の削除と端末への保存</h2>
        <p>保存した分析記録と紐づく分析結果は、履歴詳細画面から削除できます。ログイン状態やGoogle連携の処理に必要な情報は、利用中のブラウザにも保存されます。</p>
      </section>

      <section>
        <h2>入力時の注意</h2>
        <p>分析に不要な個人名、連絡先、勤務先の機密情報などは入力せず、場面を特定できない形で記述してください。</p>
      </section>
    </main>
  );
}
