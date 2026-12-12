"use client";

import { useState, type FormEvent } from "react";
import {
  keywordMaxLength,
  periodOptions,
  typeOptions,
  type RecordFilters,
} from "@/lib/record-filters";

type RecordFilterFormProps = {
  filters: RecordFilters;
  onChange: (filters: RecordFilters) => void;
};

const fieldClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base text-gray-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

// 分析履歴の検索欄。キーワードは検索ボタンで、選択項目は選んだ時点で反映する。
export function RecordFilterForm({ filters, onChange }: RecordFilterFormProps) {
  const [keyword, setKeyword] = useState(filters.q);

  // ブラウザの戻る操作などで条件が変わったら、入力欄にも反映する
  const [appliedKeyword, setAppliedKeyword] = useState(filters.q);
  if (appliedKeyword !== filters.q) {
    setAppliedKeyword(filters.q);
    setKeyword(filters.q);
  }

  // 入力途中のキーワードも、ほかの条件と一緒に反映する
  const apply = (changed: Partial<RecordFilters> = {}) => {
    onChange({ ...filters, q: keyword.trim(), ...changed });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    apply();
  };

  const handleClear = () => {
    setKeyword("");
    onChange({ q: "", type: "", period: "" });
  };

  const selects = [
    { name: "type", label: "一番高い傾向", options: typeOptions },
    { name: "period", label: "期間", options: periodOptions },
  ] as const;

  return (
    <form
      role="search"
      aria-label="分析履歴の検索"
      onSubmit={handleSubmit}
      className="mb-4 space-y-3 rounded-xl border border-emerald-100 bg-white p-4 shadow-sm"
    >
      <div>
        <label htmlFor="record-keyword" className="mb-1 block text-sm font-semibold text-gray-800">
          キーワード
        </label>
        <div className="flex gap-2">
          <input
            id="record-keyword"
            type="search"
            enterKeyHint="search"
            maxLength={keywordMaxLength}
            placeholder="例：上司 会議"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            className={`${fieldClass} min-w-0 placeholder:text-gray-500`}
          />
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white transition hover:bg-emerald-700"
          >
            検索
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {selects.map(({ name, label, options }) => (
          <div key={name} className="min-w-0">
            <label htmlFor={`record-${name}`} className="mb-1 block text-sm font-semibold text-gray-800">
              {label}
            </label>
            <select
              id={`record-${name}`}
              value={filters[name]}
              onChange={(event) => apply({ [name]: event.target.value })}
              className={fieldClass}
            >
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {(filters.q || filters.type || filters.period) && (
        <button
          type="button"
          onClick={handleClear}
          className="text-sm font-semibold text-emerald-700 hover:underline"
        >
          条件をクリア
        </button>
      )}
    </form>
  );
}
