import Link from "next/link";

export default function PublicHomePage() {
  return (
    <main className="mx-auto max-w-4xl px-5 py-12 sm:py-20">
      <section className="max-w-2xl">
        <h1 className="text-3xl font-bold leading-tight text-emerald-950 sm:text-5xl">
          自分も相手も大切にする伝え方を、練習する。
        </h1>
        <p className="mt-6 max-w-xl leading-8 text-slate-800">
          アサーションCheckは、職場や日常のコミュニケーションをAIで振り返るサービスです。
          困った場面と自分の対応を入力すると、伝え方の傾向と、次に試せる言い方が分かります。
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <Link href="/signup" className="rounded-lg bg-emerald-800 px-5 py-3 font-semibold text-white hover:bg-emerald-900">
            アカウントを作成
          </Link>
          <Link href="/assertion-guide" className="font-semibold text-emerald-800 underline">
            アサーションとは
          </Link>
        </div>
      </section>
      <section className="mt-12 max-w-2xl rounded-xl border border-emerald-100 bg-white p-6 sm:mt-16">
        <h2 className="text-xl font-bold text-emerald-950">使い方</h2>
        <ol className="mt-4 list-decimal space-y-3 pl-5 leading-7 text-slate-800">
          <li>困った場面と、そのとき自分が取った対応を入力します。</li>
          <li>AIによる傾向の分析と、相手と自分を尊重する伝え方の例を読みます。</li>
          <li>保存した分析履歴を見返し、次のコミュニケーションに活かします。</li>
        </ol>
      </section>
    </main>
  );
}
