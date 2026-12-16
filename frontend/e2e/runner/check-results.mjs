// 一部のテストが未実行でも成功扱いになるのを防ぎ、PRに実行件数を残す。
import { readFileSync, appendFileSync } from 'node:fs'

const { stats } = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const { expected, unexpected, flaky, skipped } = stats
const summary = `Playwright — 成功 ${expected}件 / 失敗 ${unexpected}件 / 再試行で成功 ${flaky}件 / スキップ ${skipped}件`
console.log(summary)
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n')
}
// テストを追加しても実行できるように、現在の33件を下限とする。
if (!Number.isInteger(expected) || expected < 33 || unexpected !== 0 || flaky !== 0 || skipped !== 0) {
  throw new Error('33件以上の成功と、失敗・再試行での成功・スキップが各0件であることを確認してください。')
}
