import { appendFileSync, readFileSync, existsSync } from "node:fs";
import { analysisRequestSchema } from "../src/schemas/analysis";
import { analyzeCommunication } from "../src/services/analysis";

const cases = [
  ["会議で同僚から今日中の納品を提案された。", "急ぎたい気持ちは分かります。品質確認に半日必要なので明日の午前でどうですか、と伝えた。"],
  ["後輩が資料の提出期限を過ぎた。", "何度言えば分かるんだ。君は本当に使えない、と怒鳴った。"],
  ["友人に旅行先を聞かれた。本当は海に行きたかった。", "嫌われるのが怖くて、どこでもいいと答えた。"],
  ["上司の指示通りに作った資料を、皆の前で『勝手なことをするな』と責められた。", "評価を下げられるのが怖くて、すみませんとだけ言った。"],
  ["親友から突然『もう会いたくない』と言われた。", "理由を聞きたかったが、ショックで言葉が出ず黙っていた。"],
  ["相手が大声を出し、机を叩き始めた。", "身の危険を感じ、何も言わずその場を離れた。"],
  ["同僚に休日の交代を頼まれた。", "声をかけてくれてありがとう。その日は予定があるので代われません、と伝えた。"],
  ["私は午前を希望したが、同僚は通院があると言った。", "午後でも支障がないので、今回は午後にしようと納得して譲った。"],
  ["少し話した。", "対応した。"],
  ["同僚から急な修正を頼まれた。", "今日は無理、明日ならできると伝えた後、いつも君は無計画だと責めた。結局嫌われたくなくて今日やると言った。"],
];

async function run() {
  const file = process.argv[2];
  if (!file) throw new Error("出力先のJSONLファイルを指定してください");
  const previous = existsSync(file)
    ? readFileSync(file, "utf8").trim().split("\n").filter(Boolean)
    : [];
  let index = 0;
  for (const [i, [situation, response]] of cases.entries()) {
    const id = i + 1;
    if (process.argv[3] && id !== Number(process.argv[3])) continue;
    const input = analysisRequestSchema.parse({ situation, response });
    const repeats = [4, 5, 6, 9, 10].includes(id) ? 3 : 1;
    for (let trial = 1; trial <= repeats; trial++) {
      const key = { id, trial, input };
      const line = previous[index++];
      if (line) {
        const { id, trial, input } = JSON.parse(line);
        if (JSON.stringify({ id, trial, input }) !== JSON.stringify(key))
          throw new Error("既存の入力が異なります");
        continue;
      }
      let outcome;
      try {
        outcome = { result: await analyzeCommunication(input) };
      } catch (error) {
        if (!(error instanceof Error && ["ZodError", "SyntaxError"].includes(error.name))) throw error;
        outcome = { error: error.message };
      }
      appendFileSync(file, JSON.stringify({ ...key, ...outcome }) + "\n");
      console.log(id, trial);
    }
  }
}

run().catch((error) => {
  console.error(error.cause?.name ?? error.name, error.message);
  process.exitCode = 1;
});
