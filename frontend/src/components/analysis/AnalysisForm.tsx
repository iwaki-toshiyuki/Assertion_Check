export const analysisTextLimit = 500;

const situationFields = [
  { id: "person", label: "相手は誰でしたか？", heading: "相手", example: "職場の上司" },
  { id: "theirContext", label: "相手はどんな状況でしたか？", heading: "相手の状況", example: "その日の会議で使う資料が必要だった", optional: true },
  { id: "myContext", label: "あなたはどんな状況でしたか？", heading: "自分の状況", example: "別の仕事の締め切りが迫っていた", optional: true },
  { id: "event", label: "何がありましたか？", heading: "起きたこと", example: "会議までに資料を作ってほしいと頼まれた" },
] as const;

export type SituationDetails = Record<(typeof situationFields)[number]["id"], string>;

export function hasRequiredSituationDetails(details: SituationDetails) {
  return situationFields.every((field) =>
    "optional" in field || details[field.id].trim().length > 0,
  );
}

export function formatSituation(details: SituationDetails) {
  return situationFields
    .flatMap(({ id, heading }) => {
      const value = details[id].trim();
      return value ? [`${heading}：${value}`] : [];
    })
    .join("\n");
}

// 分析フォームの表示・操作に必要な値とイベント処理を親コンポーネントから受け取る。
type AnalysisFormProps = {
  situationDetails: SituationDetails;
  situationLength: number;
  response: string;
  isLoading: boolean;
  errorMessage: string | null;
  canAnalyze: boolean;
  remainingCount: number | null;
  dailyLimit: number;
  onSituationChange: (field: keyof SituationDetails, value: string) => void;
  onResponseChange: (value: string) => void;
  onAnalyze: () => void;
};

function RequirementBadge({ required }: { required: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`ml-2 inline-block rounded px-2 py-0.5 align-middle text-xs font-semibold ${
        required ? "bg-emerald-100 text-emerald-900" : "bg-gray-100 text-gray-700"
      }`}
    >
      {required ? "必須" : "任意"}
    </span>
  );
}

// ユーザーの入力内容と分析実行に必要なフォームUIを表示する。
export function AnalysisForm({
  situationDetails,
  situationLength,
  response,
  isLoading,
  errorMessage,
  canAnalyze,
  remainingCount,
  dailyLimit,
  onSituationChange,
  onResponseChange,
  onAnalyze,
}: AnalysisFormProps) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-8">
      <div className="space-y-6">
        {/* 本日の分析可能回数を表示する */}
        <div
          className={`rounded-lg p-4 text-sm font-medium ${
            remainingCount === 0
              ? "bg-red-50 text-red-700"
              : "bg-emerald-50 text-emerald-800"
          }`}
        >
          {remainingCount === null
            ? "本日の分析可能回数を取得しています..."
            : `本日の分析可能回数：残り${remainingCount}回 / ${dailyLimit}回`}
        </div>
        <fieldset className="min-w-0 space-y-4" aria-describedby="situation-length">
          <legend className="mb-2 font-semibold text-gray-800">困った場面</legend>
          {situationFields.map(({ id, label, example, ...field }) => (
            <div key={id}>
              <label htmlFor={id} className="mb-1 block font-medium text-gray-800">
                {label}
                <RequirementBadge required={!("optional" in field)} />
              </label>
              <p id={`${id}-example`} className="mb-2 text-sm text-gray-700">例：{example}</p>
              <textarea
                id={id}
                name={id}
                aria-describedby={`${id}-example`}
                aria-required={!("optional" in field)}
                rows={2}
                maxLength={analysisTextLimit}
                value={situationDetails[id]}
                onChange={(event) => onSituationChange(id, event.target.value)}
                className="w-full resize-y rounded-lg border border-gray-300 p-3 text-base text-gray-900 outline-none focus:border-emerald-500"
              />
            </div>
          ))}
          <p id="situation-length" className={`text-right text-sm ${situationLength > analysisTextLimit ? "text-red-700" : "text-gray-700"}`}>
            {situationLength > analysisTextLimit && "困った場面を短くしてください。 "}
            4項目の合計（見出し込み） {situationLength} / {analysisTextLimit}
          </p>
        </fieldset>

        <div>
          <label
            htmlFor="response"
            className="mb-2 block font-semibold text-gray-800"
          >
            そのとき、どう対応しましたか？
            <RequirementBadge required />
          </label>

          <p id="response-help" className="mb-2 text-sm text-gray-700">
            そのとき言ったことや、取った行動を書いてください。何も言えなかった場合は、そのまま書いて大丈夫です。
            <span className="mt-1 block">例：「わかりました」と答えて引き受け、もともとの仕事は翌日に回した。</span>
          </p>

          <textarea
            id="response"
            name="response"
            aria-describedby="response-help"
            rows={3}
            maxLength={analysisTextLimit}
            aria-required="true"
            value={response}
            onChange={(event) => onResponseChange(event.target.value)}
            className="w-full resize-none rounded-lg border border-gray-300 p-3 text-base text-gray-900 outline-none focus:border-emerald-500"
          />

          <p className="mt-1 text-right text-sm text-gray-700">
            {response.length} / {analysisTextLimit}
          </p>
        </div>

        <button
          type="button"
          onClick={onAnalyze}
          disabled={!canAnalyze || isLoading || remainingCount === null || remainingCount === 0}
          className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          {isLoading ? "分析中..." : "分析する"}
        </button>

        {errorMessage && (
          <p role="alert" className="text-sm text-red-700">
            {errorMessage}
          </p>
        )}
      </div>
    </section>
  );
}