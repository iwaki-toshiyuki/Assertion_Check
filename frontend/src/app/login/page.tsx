import Link from "next/link";
import LoginForm from "@/components/auth/LoginForm";
import AuthPageLayout from "@/components/auth/AuthPageLayout";
import AssertionGuideLink from "@/components/assertion/AssertionGuideLink";

// ログイン画面のレイアウトを担当する
export default function LoginPage() {
  return (
    <AuthPageLayout
      title="ログイン"
      introduction={
        <section aria-labelledby="service-introduction" className="rounded-2xl border border-emerald-200 bg-white p-5 sm:p-7 lg:p-9">
          <h1 id="service-introduction" className="text-2xl font-bold leading-snug text-emerald-950 sm:text-3xl lg:text-4xl">
            自分も相手も大切にする<wbr /><span className="inline-block">伝え方を練習する</span>
          </h1>
          <p className="mt-4 text-sm leading-7 text-slate-800 sm:text-base sm:leading-8">
            職場や日常で困った場面と、そのときの自分の対応を入力すると、
            AIが伝え方の傾向と、次に試せる言い方を提案します。
            分析結果は履歴に保存されるので、あとから見返せます。
          </p>
          <div className="mt-5 sm:mt-6">
            <AssertionGuideLink />
          </div>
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
