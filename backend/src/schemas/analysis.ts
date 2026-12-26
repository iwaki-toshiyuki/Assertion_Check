import { z } from "zod";

// アサーション分析APIで受け取る入力値を検証する
export const analysisRequestSchema = z.object({
  situation: z
    .string()
    .min(1, "困った場面を入力してください")
    .max(500, "困った場面は500文字以内で入力してください"),

  response: z
    .string()
    .min(1, "そのとき取った対応を入力してください")
    .max(500, "そのとき取った対応は500文字以内で入力してください"),
});

const percentage = z.int().min(0).max(100);
const explanation = {
  feedback: z.string().trim().min(1),
  suggestion: z.string().trim().min(1),
};

// APIとDBには合計100の整数の割合だけを渡す。
export const analysisResponseSchema = z
  .object({
    assertive: percentage,
    aggressive: percentage,
    nonAssertive: percentage,
    ...explanation,
  })
  .refine(
    (data) =>
      data.assertive + data.aggressive + data.nonAssertive === 100,
    {
      message: "分析結果の割合の合計が100ではありません",
    },
  );

// モデルの得点は割合に変換する前の整数。100倍しても安全な範囲に制限する。
const points = z.int().min(0).max(Math.floor(Number.MAX_SAFE_INTEGER / 100));

export const modelResponseSchema = z.union([
  z.object({ safetyFirst: z.literal(true) }),
  z.object({ insufficient: z.literal(true), ...explanation }),
  z.object({
    safetyFirst: z.literal(false),
    assertive: points,
    aggressive: points,
    nonAssertive: points,
    ...explanation,
  }),
]);
