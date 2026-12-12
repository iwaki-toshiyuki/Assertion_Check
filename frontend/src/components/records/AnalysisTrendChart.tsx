"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { TrendRecord } from "@/types/records";

// 履歴一覧の1ページあたりの件数。詳細画面から元のページへ戻るために使う。
const RECORDS_PER_PAGE = 10;

// 横書きの日付が重ならない、1回分の最小の幅（px）
const MIN_COLUMN_WIDTH = 36;

// スマホの幅で、スクロールせずに表示できる件数
const MAX_COLUMNS_ON_MOBILE = 6;

// アサーティブを主役にするため、ほかの2本は細くする。後に描く線ほど手前に重なる。
const series = [
  { key: "nonAssertiveScore", label: "ノンアサーティブ", line: "stroke-blue-700", dot: "bg-blue-700", width: 1.5 },
  { key: "aggressiveScore", label: "アグレッシブ", line: "stroke-orange-700", dot: "bg-orange-700", width: 1.5 },
  { key: "assertiveScore", label: "アサーティブ", line: "stroke-emerald-700", dot: "bg-emerald-700", width: 3 },
] as const;

// 凡例と数値は、ほかの画面と同じ順番で表示する
const legend = [...series].reverse();

type AnalysisTrendChartProps = {
  // 新しい順に並んだ分析結果
  records: TrendRecord[];
};

// 3つの割合の変化を折れ線で表し、選んだ回の数値をグラフの下に表示する
export function AnalysisTrendChart({ records }: AnalysisTrendChartProps) {
  // グラフは左から右へ、古い順に並べる
  const points = [...records].reverse();
  const [selectedIndex, setSelectedIndex] = useState(points.length - 1);
  const selected = points[selectedIndex];

  // 各回に同じ幅を割り当て、その中央に点を置く
  const x = (index: number) => ((index + 0.5) / points.length) * 100;
  const formatDay = (record: TrendRecord) =>
    new Date(record.createdAt).toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" });

  // 幅に入りきらない場合は、最新の分析が見える右端から表示する
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollLeft = element.scrollWidth;
  }, []);

  const selectedPage = Math.floor((points.length - 1 - selectedIndex) / RECORDS_PER_PAGE) + 1;

  return (
    <div className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm">
      <p className="text-xs text-gray-700">
        グラフを押すと、その回の割合を確認できます。
        {points.length > MAX_COLUMNS_ON_MOBILE && (
          <span className="sm:hidden">横にスクロールすると、前の分析も見られます。</span>
        )}
      </p>

      <div className="mt-2 flex gap-2">
        {/* 縦軸の目盛り */}
        <div aria-hidden="true" className="relative mt-2 h-44 w-9 shrink-0 text-xs tabular-nums text-gray-700">
          {[100, 50, 0].map((value) => (
            <span key={value} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - value}%` }}>
              {value}%
            </span>
          ))}
        </div>

        {/* 上端の点が切れないように余白を取り、グラフと日付を一緒にスクロールさせる */}
        <div ref={scrollRef} className="min-w-0 flex-1 overflow-x-auto pt-2 pb-2">
          <div style={{ minWidth: points.length * MIN_COLUMN_WIDTH }}>
            <div className="relative h-44">
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute inset-0 h-full w-full overflow-visible"
              >
                {[0, 50, 100].map((y) => (
                  <line key={y} x1="0" x2="100" y1={y} y2={y} className="stroke-gray-200" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                ))}
                <line x1={x(selectedIndex)} x2={x(selectedIndex)} y1="0" y2="100" className="stroke-gray-400" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                {series.map(({ key, line, width }) => (
                  <polyline
                    key={key}
                    points={points.map((record, index) => `${x(index)},${100 - record[key]}`).join(" ")}
                    fill="none"
                    className={line}
                    strokeWidth={width}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </svg>

              {/* 選んだ回の点 */}
              {series.map(({ key, dot }) => (
                <span
                  key={key}
                  aria-hidden="true"
                  className={`absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white ${dot}`}
                  style={{ left: `${x(selectedIndex)}%`, top: `${100 - selected[key]}%` }}
                />
              ))}

              {/* 点は小さく押しにくいため、縦1列全体を押せるようにする */}
              <div className="absolute inset-0 flex">
                {points.map((record, index) => (
                  <button
                    key={record.id}
                    type="button"
                    onClick={() => setSelectedIndex(index)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    onFocus={() => setSelectedIndex(index)}
                    aria-pressed={index === selectedIndex}
                    aria-label={[
                      `${new Date(record.createdAt).toLocaleDateString("ja-JP")}の分析`,
                      ...legend.map(({ key, label }) => `${label} ${record[key]}%`),
                    ].join("、")}
                    className="min-w-0 flex-1 focus-visible:outline-2 focus-visible:outline-emerald-600"
                  />
                ))}
              </div>
            </div>

            {/* 横軸の日付。同じ日に複数回分析した場合は、最初の回にだけ表示する。 */}
            <div aria-hidden="true" className="mt-2 flex text-xs leading-none tabular-nums text-gray-700">
              {points.map((record, index) => {
                const day = formatDay(record);
                const isSameDay = index > 0 && day === formatDay(points[index - 1]);

                return (
                  <span key={record.id} className="flex min-w-0 flex-1 justify-center whitespace-nowrap">
                    {!isSameDay && day}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 選んだ回の数値。凡例も兼ねる。 */}
      <div className="mt-2 rounded-lg bg-emerald-50 p-3 text-sm text-gray-800">
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold">
            {new Date(selected.createdAt).toLocaleDateString("ja-JP")}
          </p>
          <Link
            href={`/analysis/${selected.id}?fromPage=${selectedPage}`}
            className="font-semibold text-emerald-700 hover:underline"
          >
            詳細を見る →
          </Link>
        </div>
        <ul className="mt-2 space-y-1">
          {legend.map(({ key, label, dot }) => (
            <li key={key} className="flex items-center gap-2">
              <span aria-hidden="true" className={`h-3 w-3 rounded-full ${dot}`} />
              {label}
              <span className="ml-auto font-semibold tabular-nums">{selected[key]}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
