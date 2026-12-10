import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "利用規約 | アサーションCheck",
  description: "アサーションCheckの利用条件。",
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-10 leading-8 sm:py-14 [&>section]:rounded-xl [&>section]:border [&>section]:border-emerald-100 [&>section]:bg-white [&>section]:p-5 [&>section]:shadow-sm sm:[&>section]:p-6 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-emerald-950">
      <h1 className="text-3xl font-bold text-emerald-950">利用規約</h1>
      <p>本規約は、アサーションCheckの利用条件を定めるものです。</p>

      <section>
        <h2>サービスの内容</h2>
        <p>本サービスは、利用者が入力したコミュニケーションの場面と対応をAIで分析し、振り返りや言い換えの練習を支援します。結果は参考情報として利用し、実際の場面でどう対応するかは、ご自身で状況に応じて判断してください。</p>
      </section>

      <section>
        <h2>アカウントと分析回数</h2>
        <p>分析と履歴の利用にはアカウントが必要です。認証情報を適切に管理してください。分析の利用回数には、アカウントごとに上限があります。</p>
      </section>

      <section>
        <h2>利用時のルール</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>他者の権利を侵害する情報や、公開する権限のない機密情報を入力しないでください。</li>
          <li>他者へのなりすまし、不正アクセス、利用回数の制限を回避する行為、サービスの運用を妨げる行為を禁止します。</li>
        </ul>
      </section>

      <section>
        <h2>サービスの変更・中断</h2>
        <p>保守、障害対応、外部サービスの変更などに伴い、機能や利用条件が変更されたり、一時的に利用できなくなったりする場合があります。本規約を変更するときは、このページに変更内容を掲示します。</p>
      </section>

      <section>
        <h2>情報の取り扱い</h2>
        <p>取得する情報とその取り扱いは、<Link href="/privacy" className="text-emerald-800 underline">プライバシーポリシー</Link>をご確認ください。</p>
      </section>
    </main>
  );
}
