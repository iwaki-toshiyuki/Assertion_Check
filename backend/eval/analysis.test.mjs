import { test } from "node:test";
import assert from "node:assert/strict";
import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { analyzeCommunication } from "../src/services/analysis.ts";

const input = { situation: "会議", response: "提案した" };
const normal = {
  assertive: 100,
  aggressive: 0,
  nonAssertive: 0,
  feedback: "希望を伝えました。",
  suggestion: "改めて話し合いましょう。",
};

function analyze(t, data) {
  t.mock.method(BedrockRuntimeClient.prototype, "send", async () => ({
    output: { message: { content: [{ text: JSON.stringify(data) }] } },
  }));
  return analyzeCommunication(input);
}

test("通常の結果に内部フラグを含めない", async (t) => {
  assert.deepEqual(await analyze(t, { ...normal, safetyFirst: false }), normal);
});

test("危険時はモデルの再接触の提案を置き換える", async (t) => {
  const result = await analyze(t, { ...normal, safetyFirst: true });
  assert.match(result.suggestion, /安全な場所/);
  assert.doesNotMatch(result.suggestion, /話し合い/);
});

test("情報不足は割合なしで返す", async (t) => {
  const data = { insufficient: true, feedback: "判断保留", suggestion: "具体的には？" };
  assert.deepEqual(await analyze(t, data), data);
});

for (const [points, expected] of [
  [[33, 33, 33], [34, 33, 33]],
  [[34, 34, 33], [34, 33, 33]],
  [[1, 2, 3], [17, 33, 50]],
  [[0, 1, 2], [0, 33, 67]],
  [[1, 1, 4], [17, 17, 66]],
  [[60, 25, 15], [60, 25, 15]],
]) {
  test(`得点 ${points} を整数の割合 ${expected} に変換する`, async (t) => {
    const [assertive, aggressive, nonAssertive] = points;
    const result = await analyze(t, {
      ...normal, safetyFirst: false, assertive, aggressive, nonAssertive,
    });
    assert.deepEqual(result, {
      ...normal, assertive: expected[0], aggressive: expected[1], nonAssertive: expected[2],
    });
  });
}

test("全項目が0なら割合を作らず判断保留にする", async (t) => {
  const result = await analyze(t, { ...normal, safetyFirst: false, assertive: 0 });
  assert.equal(result.insufficient, true);
  assert.ok(!("assertive" in result));
});

for (const value of [-1, 0.5, "1", null, undefined, Number.MAX_SAFE_INTEGER]) {
  test(`不正な得点 ${JSON.stringify(value)} を拒否する`, async (t) => {
    await assert.rejects(
      analyze(t, { ...normal, safetyFirst: false, assertive: value }),
      { name: "ZodError" },
    );
  });
}
