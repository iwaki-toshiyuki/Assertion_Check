"use client";

import { useEffect, useRef, useState } from "react";
import { fetchAuthSession } from "aws-amplify/auth";
import { env } from "@/lib/env";

const stateKey = "assertion-check.google-link-state";
type LinkStatus = "disabled" | "linked" | "available" | "ineligible";

// 画面にそのまま表示できる日本語のエラー。通信やSDKの英語のエラーと区別する。
class LinkError extends Error {}

async function linkRequest<T>(path = "", body?: object): Promise<T> {
  const session = await fetchAuthSession();
  const accessToken = session.tokens?.accessToken?.toString();
  if (!accessToken) throw new LinkError("メールアドレスとパスワードでログインし直してください。");

  const response = await fetch(`${env.apiBaseUrl}/api/users/me/google-link${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(body && { "Content-Type": "application/json" }),
    },
    body: body && JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new LinkError(data?.error || "Google連携を確認できませんでした。時間をおいてお試しください。");
  }
  return response.json();
}

async function loadLinkStatus() {
  const query = new URLSearchParams(window.location.search);
  const code = query.get("code");
  const state = query.get("state");
  let message = "";

  // 同じタブで始めた連携だけを完了し、認可コードとstateをURLから取り除く。
  if (query.has("code") || query.has("error")) {
    const expected = sessionStorage.getItem(stateKey);
    sessionStorage.removeItem(stateKey);
    window.history.replaceState(null, "", window.location.pathname);

    if (code && state && state === expected && !query.has("error")) {
      try {
        const { status } = await linkRequest<{ status: LinkStatus }>("/finish", { code, state });
        return { status, message: "" };
      } catch (error) {
        message = error instanceof LinkError ? error.message : "Google連携に失敗しました。";
      }
    } else {
      message = "Google連携が完了しませんでした。必要に応じて、もう一度お試しください。";
    }
  }

  const { status } = await linkRequest<{ status: LinkStatus }>();
  return { status, message };
}

export default function GoogleAccountLink() {
  const request = useRef<ReturnType<typeof loadLinkStatus> | null>(null);
  const [status, setStatus] = useState<LinkStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    // 開発時にEffectが再実行されても、一度きりの認可コードを重複送信しない。
    request.current ??= loadLinkStatus();
    request.current.then((result) => {
      if (!active) return;
      setStatus(result.status);
      setError(result.message);
    }).catch(() => {
      if (active) setError("Google連携の状態を取得できませんでした。ページを開き直してください。");
    });
    return () => { active = false; };
  }, []);

  async function startLink() {
    setBusy(true);
    setError("");
    try {
      const { url, state } = await linkRequest<{ url: string; state: string }>("/start", {});
      if (new URL(url).origin !== "https://accounts.google.com") {
        throw new LinkError("Googleの認証画面を開けませんでした。");
      }
      sessionStorage.setItem(stateKey, state);
      window.location.assign(url);
    } catch (error) {
      setError(error instanceof LinkError ? error.message : "Google連携を開始できませんでした。");
      setBusy(false);
    }
  }

  return (
    <section id="google-account-link" className="space-y-3 rounded-xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="font-semibold text-emerald-900">Googleアカウント連携</h2>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {status === null && !error && <p role="status" className="text-sm">連携状態を確認しています…</p>}
      {status === "linked" && <p role="status" className="text-sm">Googleアカウントは連携済みです。次回からGoogleでログインできます。</p>}
      {status === "disabled" && <p className="text-sm">Google連携は現在利用できません。</p>}
      {status === "ineligible" && <p className="text-sm">確認済みのメールアカウントで利用できます。</p>}
      {status === "available" && (
        <>
          <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
            Googleアカウントを連携すると、次回からGoogleでログインできます。ログインをより安全にするため、Googleアカウントの「2段階認証プロセス」を有効にすることをおすすめします。
          </p>
          <p className="text-sm text-gray-700">登録済みのメールアドレスと同じGoogleアカウントを選んでください。連携後も現在の分析履歴を利用できます。</p>
          <button
            type="button"
            disabled={busy}
            onClick={startLink}
            className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {busy ? "Google認証を開始しています…" : "Googleアカウントを連携"}
          </button>
        </>
      )}
    </section>
  );
}
