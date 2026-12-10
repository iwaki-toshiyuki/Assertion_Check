import Link from "next/link";
import LoginForm from "@/components/auth/LoginForm";
import AuthPageLayout from "@/components/auth/AuthPageLayout";

// ログイン画面のレイアウトを担当する
export default function LoginPage() {
  return (
    <AuthPageLayout
      title="ログイン"
      introduction={
        <section aria-labelledby="service-introduction" className="mb-8 rounded-xl border border-emerald-200 bg-emerald-100/60 p-5 sm:p-6">
          <h2 id="service-introduction" className="text-lg font-bold leading-snug text-emerald-950">
            自分も相手も大切にする伝え方を練習する
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-800">
            職場や日常で困った場面と、そのときの自分の対応を入力すると、
            AIが伝え方の傾向と、次に試せる言い方を提案します。
            分析結果は履歴に保存されるので、あとから見返せます。
          </p>
        </section>
      }
      footer={
        // 新規登録画面へのリンク
        <p>
          アカウントをお持ちでない方は
          <Link
            href="/signup"
            className="ml-1 font-semibold text-emerald-700 hover:underline"
          >
            新規登録
          </Link>
        </p>
      }
    >
      {/* ログインフォームを表示する */}
      <LoginForm />
    </AuthPageLayout>
  );
}
