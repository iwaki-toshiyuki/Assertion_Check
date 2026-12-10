import type { ReactNode } from "react";
import AssertionGuideLink from "@/components/assertion/AssertionGuideLink";
import InformationLinks from "@/components/layout/InformationLinks";

// 認証画面（ログイン・新規登録・メール認証）の共通レイアウトに必要な値を受け取る。
type AuthPageLayoutProps = {
  title: string;
  description?: string;
  introduction?: ReactNode;
  informationFrom?: "/signup";
  children: ReactNode;
  footer?: ReactNode;
};

// 認証画面で共通利用する背景・見出し・カード形式の入力エリアを表示する。
export default function AuthPageLayout({
  title,
  description,
  introduction,
  informationFrom,
  children,
  footer,
}: AuthPageLayoutProps) {
  const Title = introduction ? "h2" : "h1";
  const guideAboveForm = informationFrom === "/signup";

  return (
    <main className="flex min-h-dvh flex-1 flex-col bg-emerald-50 px-4 py-8 sm:px-6 sm:py-12">
      <div className={`mx-auto w-full ${introduction ? "max-w-xl" : "max-w-md"}`}>
        <div className="mb-6 text-center sm:mb-8">
          <p className="text-2xl font-bold text-emerald-800">🍀 アサーションCheck</p>
          {guideAboveForm && <div className="mt-3 text-left"><AssertionGuideLink /></div>}
        </div>

        <div className="space-y-6">
          {introduction}

          <section aria-labelledby="auth-title" className="rounded-xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
            <header className="mb-6 text-center">
              <Title id="auth-title" className="text-xl font-bold text-emerald-900">{title}</Title>
              {description && <p className="mt-2 text-sm text-gray-800">{description}</p>}
            </header>
            {children}
          </section>
        </div>

        {footer && (
          <div className="mt-6 text-center text-sm text-gray-800">{footer}</div>
        )}
        <div className="mt-6 space-y-4">
          {!introduction && !guideAboveForm && <AssertionGuideLink />}
          <InformationLinks from={informationFrom} includeGuide={false} />
        </div>
      </div>
    </main>
  );
}
