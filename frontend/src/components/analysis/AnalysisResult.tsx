import type { AnalysisResultData } from "@/types/analysis";

// 色は、ホーム画面の推移グラフやアサーションの説明画面と揃える
const scores = [
  { key: "assertive", label: "アサーティブ", color: "bg-emerald-700" },
  { key: "aggressive", label: "アグレッシブ", color: "bg-orange-700" },
  { key: "nonAssertive", label: "ノンアサーティブ", color: "bg-blue-700" },
] as const;

type AnalysisResultProps = {
  result: AnalysisResultData;
};

// APIから取得したアサーション分析結果を表示する。
export function AnalysisResult({ result }: AnalysisResultProps) {
  return (
    <section className="mt-8 rounded-2xl bg-white p-5 shadow-sm sm:p-8">
      <h2 className="mb-4 text-xl font-bold text-gray-800">分析結果</h2>
      <p className="mb-4 text-sm leading-relaxed text-gray-700">
        本分析結果はAIによる参考評価であり、利用者の人格や能力を判定するものではありません。
      </p>

      {/* 3つの割合の横棒グラフ。数値は文字でも表示するため、棒は読み上げの対象外にする。 */}
      <ul className="space-y-4">
        {scores.map(({ key, label, color }) => (
          <li key={key}>
            <div className="flex items-baseline justify-between gap-2 text-gray-900">
              <span>{label}</span>
              <span className="font-semibold tabular-nums">{result[key]}%</span>
            </div>
            <div aria-hidden="true" className="mt-1 h-4 overflow-hidden rounded bg-gray-100">
              <div className={`h-full rounded-r ${color}`} style={{ width: `${result[key]}%` }} />
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6">
        <h3 className="font-semibold text-gray-800">フィードバック</h3>
        <p className="mt-2 break-words text-gray-800">{result.feedback}</p>
      </div>

      <div className="mt-6">
        <h3 className="font-semibold text-gray-800">改善例</h3>
        <p className="mt-2 break-words text-gray-800">{result.suggestion}</p>
      </div>
    </section>
  );
}