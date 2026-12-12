// 分析履歴の絞り込み条件。空文字は「指定なし」を表す。
export type RecordFilters = {
  q: string;
  type: string;
  period: string;
};

export const keywordMaxLength = 100;

export const typeOptions = [
  { value: "", label: "すべて" },
  { value: "assertive", label: "アサーティブ" },
  { value: "aggressive", label: "アグレッシブ" },
  { value: "nonAssertive", label: "ノンアサーティブ" },
];

export const periodOptions = [
  { value: "", label: "すべて" },
  { value: "1w", label: "直近1週間" },
  { value: "1m", label: "直近1か月" },
  { value: "3m", label: "直近3か月" },
];

type ReadableParams = { get: (name: string) => string | null };

// URLのページ番号を読み取る。不正な値は1ページ目として扱う。
export function readPage(value: string | null): number {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

// URLの絞り込み条件を読み取る。不正な値は「指定なし」として扱う。
export function readRecordFilters(params: ReadableParams): RecordFilters {
  const readOption = (name: string, options: { value: string }[]) => {
    const value = params.get(name) ?? "";
    return options.some((option) => option.value === value) ? value : "";
  };

  return {
    q: (params.get("q") ?? "").trim().slice(0, keywordMaxLength),
    type: readOption("type", typeOptions),
    period: readOption("period", periodOptions),
  };
}

// ページ番号と、指定のある絞り込み条件だけをクエリ文字列にする
export function buildRecordQuery(
  page: number,
  filters: RecordFilters,
  pageKey: "page" | "fromPage" = "page",
): string {
  const params = new URLSearchParams({ [pageKey]: String(page) });

  for (const [name, value] of Object.entries(filters)) {
    if (value) params.set(name, value);
  }

  return params.toString();
}
