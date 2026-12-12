import { and, count, desc, eq, gte, ilike, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "./client.js";
import { records, analysisResults } from "./schema.js";
import type { RecordFilters } from "../schemas/records.js";

const { assertiveScore, aggressiveScore, nonAssertiveScore } = analysisResults;

// 割合が一番高いタイプの条件。同じ割合で並んだ場合は、どちらのタイプにも含める。
const typeConditions = {
  assertive: sql`${assertiveScore} >= greatest(${aggressiveScore}, ${nonAssertiveScore})`,
  aggressive: sql`${aggressiveScore} >= greatest(${assertiveScore}, ${nonAssertiveScore})`,
  nonAssertive: sql`${nonAssertiveScore} >= greatest(${assertiveScore}, ${aggressiveScore})`,
};

const periodIntervals = { "1w": "7 days", "1m": "1 month", "3m": "3 months" };

// 入力フォームが「困った場面」に自動で付ける見出しを除いた本文。
// 見出しを含めると、「相手」で検索したときにすべての履歴が一致してしまう。
const situationBody = sql`regexp_replace(${records.situation}, '^(相手の状況|自分の状況|相手|起きたこと)：', '', 'gn')`;

// 所有者と絞り込み条件から、一覧と件数で共通の検索条件を作る
function buildRecordConditions(userId: number, { q, type, period }: RecordFilters) {
  const conditions: (SQL | undefined)[] = [eq(records.userId, userId)];

  // 空白で区切られた言葉は、すべて含む履歴だけを対象にする
  for (const word of q?.split(/\s+/).filter(Boolean) ?? []) {
    // LIKEの特殊文字を、普通の文字として検索する
    const pattern = `%${word.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(or(ilike(situationBody, pattern), ilike(records.response, pattern)));
  }

  if (type) {
    conditions.push(typeConditions[type]);
  }

  if (period) {
    conditions.push(gte(records.createdAt, sql`now() - ${periodIntervals[period]}::interval`));
  }

  return and(...conditions);
}


// 指定したユーザーの分析履歴を、条件で絞り込んでページ単位で取得する
export async function findRecordsByUserId(
  userId: number,
  page: number,
  limit: number,
  filters: RecordFilters = {},
) {
  const db = await getDb();

  // 取得開始位置を計算する
  const offset = (page - 1) * limit;

  return db
    .select({
      id: records.id,
      situation: records.situation,
      response: records.response,
      createdAt: records.createdAt,
      assertiveScore: analysisResults.assertiveScore,
      aggressiveScore: analysisResults.aggressiveScore,
      nonAssertiveScore: analysisResults.nonAssertiveScore,
    })
    .from(records)
    .innerJoin(
      analysisResults,
      eq(records.id, analysisResults.recordId),
    )
    .where(buildRecordConditions(userId, filters))
    .orderBy(desc(records.createdAt), desc(records.id))
    .limit(limit)
    .offset(offset);
}

// 指定したユーザーが所有する分析履歴の詳細を取得する
export async function findRecordByIdAndUserId(
  recordId: number,
  userId: number,
) {
  const db = await getDb();

  const [record] = await db
    .select({
      id: records.id,
      situation: records.situation,
      response: records.response,
      createdAt: records.createdAt,
      assertiveScore: analysisResults.assertiveScore,
      aggressiveScore: analysisResults.aggressiveScore,
      nonAssertiveScore: analysisResults.nonAssertiveScore,
      feedback: analysisResults.feedback,
      improvement: analysisResults.improvement,
    })
    .from(records)
    .innerJoin(
      analysisResults,
      eq(records.id, analysisResults.recordId),
    )
    // 履歴IDだけでなく、所有者のユーザーIDも条件に含める
    .where(
      and(
        eq(records.id, recordId),
        eq(records.userId, userId),
      ),
    )
    .limit(1);

  return record;
}

// 指定したユーザーの分析履歴のうち、条件に合う総件数を取得する
export async function countRecordsByUserId(
  userId: number,
  filters: RecordFilters = {},
) {
  const db = await getDb();

  const [result] = await db
    .select({
      total: count(),
    })
    .from(records)
    .innerJoin(
      analysisResults,
      eq(records.id, analysisResults.recordId),
    )
    .where(buildRecordConditions(userId, filters));

  return result.total;
}

// 本人の履歴と分析結果を、まとめて物理削除する。
export async function deleteRecordByIdAndUserId(
  recordId: number,
  userId: number,
) {
  const db = await getDb();

  return db.transaction(async (tx) => {
    // 所有者を確認し、削除完了まで対象の履歴をロックする。
    const [record] = await tx
      .select({ id: records.id })
      .from(records)
      .where(
        and(
          eq(records.id, recordId),
          eq(records.userId, userId),
        ),
      )
      .for("update");

    if (!record) {
      return false;
    }

    // 外部キー制約があるため、分析結果を先に削除する。
    await tx
      .delete(analysisResults)
      .where(eq(analysisResults.recordId, record.id));

    const [deletedRecord] = await tx
      .delete(records)
      .where(
        and(
          eq(records.id, record.id),
          eq(records.userId, userId),
        ),
      )
      .returning({ id: records.id });

    // 想定外の失敗時は例外にし、分析結果の削除も取り消す。
    if (!deletedRecord) {
      throw new Error("分析履歴の削除に失敗しました");
    }

    return true;
  });
}
