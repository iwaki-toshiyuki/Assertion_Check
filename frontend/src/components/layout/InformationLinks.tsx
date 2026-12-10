import Link from "next/link";

const informationPages = [
  { href: "/assertion-guide", label: "アサーションとは" },
  { href: "/terms", label: "利用規約" },
  { href: "/privacy", label: "プライバシーポリシー" },
];

// ログイン前の画面とマイページから、同じ公開情報へ案内する。
export default function InformationLinks({
  from,
  includeGuide = true,
}: {
  from?: "/mypage" | "/signup";
  includeGuide?: boolean;
}) {
  const links = includeGuide ? informationPages : informationPages.slice(1);
  return (
    <nav aria-label="サービス情報" className="space-y-4">
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={from ? { pathname: href, query: { from } } : href}
          className="flex items-center justify-between gap-4 rounded-xl border border-emerald-100 bg-white p-5 shadow-sm transition-colors hover:border-emerald-200 hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:p-6"
        >
          <span className="text-sm font-medium text-gray-800">{label}</span>
          <span className="text-xl text-gray-500" aria-hidden="true">›</span>
        </Link>
      ))}
    </nav>
  );
}
