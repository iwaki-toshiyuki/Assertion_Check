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

test("合計が100以外なら拒否する", async (t) => {
  await assert.rejects(analyze(t, { ...normal, safetyFirst: false, aggressive: 1 }), /合計/);
});
