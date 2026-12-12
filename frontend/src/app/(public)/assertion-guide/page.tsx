import Image from "next/image";

// アサーションと3つのコミュニケーションタイプを説明する画面
export default function AssertionGuidePage() {
  return (
    <main className="min-h-full bg-emerald-50">
      <div className="mx-auto max-w-2xl px-4 pb-12 sm:px-6">
        {/* ページタイトル */}
        <header className="pt-8 pb-6 sm:pt-10">
          <h1 className="text-2xl font-bold text-emerald-900">
            アサーションとは
          </h1>
          <p className="mt-2 text-sm text-gray-800">
            自分も相手も大切にするコミュニケーション
          </p>
        </header>

        <div className="space-y-6">
          <section className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-emerald-900">アサーションCheckとは</h2>
            <p className="mt-4 text-sm leading-7 text-gray-800">
              職場や日常で困った場面と、そのとき自分が取った対応を入力すると、
              AIが伝え方の傾向を3つのタイプで示し、相手と自分の両方を尊重する言い方を提案します。
              結果は履歴に保存されるので、あとから読み返して練習に活かせます。
            </p>
          </section>
          <section className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-emerald-900">使い方</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-7 text-gray-800">
              <li>困った場面と、そのとき自分が取った対応を入力します。</li>
              <li>AIによる傾向の分析と、相手と自分を尊重する伝え方の例を読みます。</li>
              <li>ホーム画面のグラフと分析履歴で変化を振り返り、次のコミュニケーションに活かします。</li>
            </ol>
          </section>
          {/* アサーションの概要 */}
          <section className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-emerald-900">
              アサーションとは？
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-800">
              アサーションとは、自分の気持ちや考えを大切にしながら、
              相手の気持ちや考えも尊重して伝えるコミュニケーションの考え方です。
            </p>

            <p className="mt-3 text-sm leading-7 text-gray-800">
              自分の意見を我慢することでも、相手に一方的に押し付けることでもありません。
              お互いを尊重しながら、自分の考えを適切に伝えることを目指します。
            </p>
          </section>

          {/* 3つのコミュニケーションタイプ */}
          <section>
            <h2 className="mb-4 text-lg font-bold text-emerald-900">
              3つのコミュニケーションタイプ
            </h2>

            <div className="space-y-4">
              {/* アサーティブ */}
              <article className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
                <h3 className="font-bold text-emerald-700">
                  ① アサーティブ
                </h3>

                <p className="mt-2 text-sm font-medium text-gray-800">
                  自分も相手も尊重するタイプ
                </p>

                <p className="mt-3 text-sm leading-7 text-gray-800">
                  自分の気持ちや意見を率直に伝えながら、
                  相手の立場や考えにも配慮するコミュニケーションです。
                </p>
              </article>

              {/* アグレッシブ */}
              <article className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
                <h3 className="font-bold text-orange-700">
                  ② アグレッシブ
                </h3>

                <p className="mt-2 text-sm font-medium text-gray-800">
                  自分の主張を優先するタイプ
                </p>

                <p className="mt-3 text-sm leading-7 text-gray-800">
                  自分の意見や要求を強く押し出し、
                  相手の気持ちや立場への配慮が不足しやすいコミュニケーションです。
                </p>
              </article>

              {/* ノンアサーティブ */}
              <article className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
                <h3 className="font-bold text-blue-700">
                  ③ ノンアサーティブ
                </h3>

                <p className="mt-2 text-sm font-medium text-gray-800">
                  自分の気持ちを抑えやすいタイプ
                </p>

                <p className="mt-3 text-sm leading-7 text-gray-800">
                  相手の意見や要求を優先し、
                  自分の気持ちや考えを十分に伝えられないコミュニケーションです。
                </p>
              </article>
            </div>
          </section>

          {/* 具体例 */}
          <section className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-emerald-900">
              具体例で比較してみよう
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-800">
              例えば、上司から急な仕事を頼まれたものの、
              すでに別の仕事で手がいっぱいだった場合を考えてみましょう。
            </p>

            <div className="mt-5 space-y-5">
              <div>
                <h3 className="text-sm font-bold text-emerald-700">
                  アサーティブ
                </h3>
                <p className="mt-2 rounded-lg bg-emerald-50 p-4 text-sm leading-7 text-gray-800">
                  「今は別の業務を進めているため、
                  すぐに対応するのは難しい状況です。
                  どちらを優先すべきか相談させていただけますか？」
                </p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-orange-700">
                  アグレッシブ
                </h3>
                <p className="mt-2 rounded-lg bg-orange-50 p-4 text-sm leading-7 text-gray-800">
                  「今忙しいんですけど！
                  そんな仕事まで押し付けないでください！」
                </p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-blue-700">
                  ノンアサーティブ
                </h3>
                <p className="mt-2 rounded-lg bg-blue-50 p-4 text-sm leading-7 text-gray-800">
                  「はい、わかりました……。」
                  （本当は余裕がないものの、断れずに引き受ける）
                </p>
              </div>
            </div>
          </section>

          {/* 推移グラフの見方 */}
          <section className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-emerald-900">
              「分析結果の推移」グラフの見方
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-800">
              ホーム画面では、直近20件の分析結果を折れ線グラフで振り返れます。
              3つのタイプの割合が、分析を重ねるごとにどう変わったかを確認できます。
            </p>

            <figure className="mt-5">
              <Image
                src="/analysis-trend-example.webp"
                width={576}
                height={696}
                alt="分析結果の推移グラフの例。6回の分析で、アサーティブの割合が30%から70%に増え、アグレッシブは30%から10%、ノンアサーティブは40%から20%に減っている。"
                className="mx-auto h-auto w-full max-w-72"
                unoptimized
              />
              <figcaption className="mt-2 text-center text-xs text-gray-700">
                グラフの表示例（数値は見本です）
              </figcaption>
            </figure>

            <ul className="mt-5 list-disc space-y-3 pl-5 text-sm leading-7 text-gray-800">
              <li>左が古い分析、右が新しい分析です。画面に入りきらないときは、横にスクロールすると前の分析も見られます。</li>
              <li>
                緑の太い線がアサーティブ、オレンジの線がアグレッシブ、青の線がノンアサーティブの割合です。
              </li>
              <li>
                グラフを押すと、その回の日付と割合が下に表示されます。「詳細を見る」から、フィードバックや改善例も読み返せます。
              </li>
            </ul>

            <p className="mt-4 text-sm leading-7 text-gray-800">
              割合は、入力した場面や書き方によっても変わります。
              1回ごとの上下は気にしすぎず、全体の流れを見る目安として使ってください。
            </p>
          </section>

          {/* まとめ */}
          <section className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-emerald-900">
              アサーションを身につけるために
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-800">
              アサーティブな伝え方は、最初から上手にできる必要はありません。
              日々のコミュニケーションを振り返り、
              少しずつ練習していくことが大切です。
            </p>

            <p className="mt-3 text-sm leading-7 text-gray-800">
              小さな場面から、次に使えそうな一言を考えてみましょう。
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}