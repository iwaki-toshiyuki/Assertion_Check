"use client";

import { useEffect, useState } from "react";
import { fetchAuthSession } from "aws-amplify/auth";
import { AnalysisTrendChart } from "@/components/records/AnalysisTrendChart";
import { env } from "@/lib/env";
import type { TrendRecord } from "@/types/records";

// 直近の分析結果を取得し、推移グラフを表示する
export function AnalysisTrend() {
  // nullは取得中を表す
  const [records, setRecords] = useState<TrendRecord[] | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isActive = true;

    const fetchTrend = async () => {
      try {
        const session = await fetchAuthSession();
        const accessToken = session.tokens?.accessToken?.toString();

        if (!accessToken) {
          throw new Error("認証情報を取得できませんでした");
        }

        const response = await fetch(`${env.apiBaseUrl}/api/records/trend`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("分析結果の推移の取得に失敗しました");
        }

        const data: { records: TrendRecord[] } = await response.json();

        if (isActive) setRecords(data.records);
      } catch (error) {
        console.error("分析結果の推移の取得に失敗しました:", error);
        if (isActive) setHasError(true);
      }
    };

    void fetchTrend();

    return () => {
      isActive = false;
    };
  }, []);

  // 分析が1件もない場合は、履歴一覧側の案内だけを表示する
  if (records?.length === 0) return null;

  return (
    <section className="mb-8 lg:sticky lg:top-8 lg:mb-0 lg:w-1/2 lg:shrink-0">
      <h2 className="mb-4 text-xl font-bold text-gray-800">分析結果の推移</h2>
      <p className="mb-4 text-sm leading-relaxed text-gray-700">
        AIの分析基準は更新されることがあります。過去との割合の差には、基準の違いも影響します。
      </p>

      {hasError ? (
        <p role="alert" className="rounded-xl bg-white p-6 text-center text-red-700">
          分析結果の推移を取得できませんでした。時間をおいて再度お試しください。
        </p>
      ) : records === null ? (
        <p className="rounded-xl bg-white p-6 text-center text-gray-800">
          分析結果の推移を読み込んでいます...
        </p>
      ) : (
        <AnalysisTrendChart records={records} />
      )}
    </section>
  );
}
