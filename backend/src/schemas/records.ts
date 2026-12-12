import { z } from "zod";

// 分析履歴の絞り込み条件を検証する。未指定の条件では絞り込まない。
export const recordFiltersSchema = z.object({
  // PostgreSQLが扱えないNULL文字は受け付けない
  q: z.string().trim().max(100).refine((value) => !value.includes("\0")).optional(),
  type: z.enum(["assertive", "aggressive", "nonAssertive"]).optional(),
  period: z.enum(["1w", "1m", "3m"]).optional(),
});

export type RecordFilters = z.infer<typeof recordFiltersSchema>;
