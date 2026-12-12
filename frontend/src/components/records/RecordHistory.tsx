"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { fetchAuthSession } from "aws-amplify/auth";
import { env } from "@/lib/env";
import { RecordCard } from "@/components/records/RecordCard";
import { RecordFilterForm } from "@/components/records/RecordFilterForm";
import {
  buildRecordQuery,
  readPage,
  readRecordFilters,
  type RecordFilters,
} from "@/lib/record-filters";
import type {
  AnalysisRecord,
  Pagination,
  PaginatedRecordsResponse,
} from "@/types/records";

// ログインユーザーの分析履歴を、検索欄とページ切り替えつきで一覧表示する。
export function RecordHistory() {
  // ページ番号と絞り込み条件はURLで管理し、戻る・進む操作でも元の表示に戻せるようにする。
  const searchParams = useSearchParams();
  const page = readPage(searchParams.get("page"));
  const filters = readRecordFilters(searchParams);
  const query = buildRecordQuery(page, filters);
  const isFiltered = Boolean(filters.q || filters.type || filters.period);

  // APIから取得した分析履歴を管理する。
  const [records, setRecords] = useState<AnalysisRecord[]>([]);

  // データ取得中の状態を管理する。
  const [isLoading, setIsLoading] = useState(true);

  // データ取得時のエラーメッセージを管理する。
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // APIから取得したページネーション情報
  const [pagination, setPagination] = useState<Pagination | null>(null);

  // 絞り込みなしでも履歴が1件もない場合は、検索欄を表示しない
  const [hasNoHistory, setHasNoHistory] = useState(false);

  // ページ番号や絞り込み条件が変わったら分析履歴を取得する
  useEffect(() => {
    // ページ切り替え時に古いリクエスト結果が反映されないようにする
    let isActive = true;

    const fetchRecords = async () => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const session = await fetchAuthSession();
        const accessToken = session.tokens?.accessToken?.toString();

        if (!accessToken) {
          throw new Error("認証情報を取得できませんでした");
        }

        // 現在のページ番号と絞り込み条件を指定して履歴を取得する
        const response = await fetch(
          `${env.apiBaseUrl}/api/records?${query}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
            cache: "no-store",
          },
        );

        if (!response.ok) {
          throw new Error("分析履歴の取得に失敗しました");
        }

        const data: PaginatedRecordsResponse = await response.json();

        if (!isActive) {
          return;
        }

        // 削除などでページ数が減った場合は、最後の有効なページへ移動する。
        // 履歴が0件の場合は1ページ目として扱う。
        const lastPage = Math.max(1, data.pagination.totalPages);

        const params = new URLSearchParams(query);

        if (Number(params.get("page")) > lastPage) {
          params.set("page", String(lastPage));
          window.history.replaceState(null, "", `/?${params}`);
          return;
        }

        setRecords(data.records);
        setPagination(data.pagination);

        // 条件がページ番号だけの場合は、絞り込みをしていない
        setHasNoHistory(data.pagination.total === 0 && params.size === 1);
      } catch (error) {
        if (!isActive) {
          return;
        }

        console.error("分析履歴の取得に失敗しました:", error);

        setErrorMessage(
          "分析履歴を取得できませんでした。時間をおいて再度お試しください。",
        );
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void fetchRecords();

    return () => {
      isActive = false;
    };
  }, [query]);

  // URLを更新して、ページや絞り込み条件を切り替える
  const navigate = (newPage: number, newFilters: RecordFilters) => {
    window.history.pushState(null, "", `/?${buildRecordQuery(newPage, newFilters)}`);
  };

  return (
    <section className="lg:min-w-0 lg:flex-1">
      <h2 className="mb-4 text-xl font-bold text-gray-800">
        分析履歴
      </h2>

      {!hasNoHistory && (
        <RecordFilterForm
          filters={filters}
          onChange={(newFilters) => navigate(1, newFilters)}
        />
      )}

      {/* 絞り込んだ結果の件数。画面の読み上げにも伝える。 */}
      <p role="status" className="text-sm text-gray-700">
        {isFiltered && !isLoading && !errorMessage && pagination && (
          <span className="mb-4 block">{pagination.total}件見つかりました。</span>
        )}
      </p>

      {isLoading ? (
        // データ取得中
        <p className="rounded-xl bg-white p-6 text-center text-gray-800">
          分析履歴を読み込んでいます...
        </p>
      ) : errorMessage ? (
        // データ取得失敗
        <p
          role="alert"
          className="rounded-xl bg-white p-6 text-center text-red-700"
        >
          {errorMessage}
        </p>
      ) : records.length === 0 ? (
        // 表示できる分析履歴がない場合
        <p className="rounded-xl bg-white p-6 text-center text-gray-800">
          {isFiltered
            ? "条件に合う分析履歴はありません。"
            : "分析履歴はまだありません。"}
        </p>
      ) : (
        <div>
          {/* 分析履歴一覧 */}
          <div className="space-y-4">
            {records.map((record) => (
              <RecordCard
                key={record.id}
                record={record}
                page={page}
                filters={filters}
              />
            ))}
          </div>

          {/* ページネーション */}
          {pagination && pagination.totalPages > 1 && (
            <nav
              aria-label="分析履歴のページ切り替え"
              className="mt-8 flex items-center justify-center gap-4"
            >
              <button
                type="button"
                onClick={() => navigate(page - 1, filters)}
                disabled={page <= 1 || isLoading}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                前へ
              </button>

              <span className="text-sm text-gray-700">
                {pagination.page} / {pagination.totalPages} ページ
              </span>

              <button
                type="button"
                onClick={() => navigate(page + 1, filters)}
                disabled={
                  page >= pagination.totalPages || isLoading
                }
                className="rounded-lg bg-emerald-600 px-4 py-2 text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                次へ
              </button>
            </nav>
          )}
        </div>
      )}
    </section>
  );
}
