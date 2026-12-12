import { Suspense } from "react";
import Link from "next/link";
import { AnalysisTrend } from "@/components/records/AnalysisTrend";
import { RecordHistory } from "@/components/records/RecordHistory";
import AssertionGuideLink from "@/components/assertion/AssertionGuideLink";

// ホーム画面。分析結果の推移と、ログインユーザーの分析履歴を表示する。
export default function Home() {
  return (
    <main className="min-h-full bg-emerald-50 px-4 py-8">
      <div className="mx-auto max-w-2xl">
        {/* 画面タイトル */}
        <header className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-emerald-800 sm:text-3xl">
            アサーションCheck
          </h1>

          <p className="mt-3 text-gray-800">
            これまでの分析結果を振り返りましょう。
          </p>
        </header>

        {/* アサーションの説明画面への案内 */}
        <div className="mb-8">
          <AssertionGuideLink />
        </div>

        {/* 新規作成画面へのリンク */}
        <div className="mb-8">
          <Link
            href="/analysis/new"
            className="block rounded-lg bg-emerald-600 px-4 py-3 text-center font-semibold text-white transition hover:bg-emerald-700"
          >
            新規作成
          </Link>
        </div>

      </div>

      {/* PCなど幅の広い画面では、左に推移グラフ、右に検索欄と履歴一覧を並べる */}
      <div className="mx-auto max-w-2xl lg:flex lg:max-w-5xl lg:items-start lg:gap-8">
        {/* 分析結果の推移 */}
        <AnalysisTrend />

        {/* 分析履歴一覧。URLの検索条件を読み取れるまで待機する。 */}
        <Suspense>
          <RecordHistory />
        </Suspense>
      </div>
    </main>
  );
}