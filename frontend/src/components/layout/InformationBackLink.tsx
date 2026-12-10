"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

const backLabels = new Map([
  ["/login", "ログイン画面に戻る"],
  ["/mypage", "マイページに戻る"],
  ["/", "ホームに戻る"],
  ["/signup", "新規登録に戻る"],
  ["/analysis/new", "分析フォームに戻る"],
]);

export default function InformationBackLink() {
  const from = useSearchParams().get("from");

  // 戻り先はアプリ内の既知の画面だけに限定する。
  const destination = from && (backLabels.has(from) || /^\/analysis\/[0-9]+$/.test(from))
    ? from
    : "/login";
  const label = backLabels.get(destination) ?? "分析結果に戻る";

  return (
    <Link href={destination} className="inline-block text-sm font-semibold text-emerald-800 hover:underline">
      <span aria-hidden="true">← </span>{label}
    </Link>
  );
}
