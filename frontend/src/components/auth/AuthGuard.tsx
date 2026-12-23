"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { logoutKey } from "@/lib/auth/logout-sync";
import { fetchCurrentUser } from "@/lib/auth/current-user";

// AuthGuardで保護する子コンポーネントの型
type AuthGuardProps = {
  children: ReactNode;
};

// 認証状態に応じてページの表示を制御する
export default function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();

  // 認証状態の確認結果を管理する
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let revision = 0;
    let owner: string | undefined;

    const leave = () => {
      active = false;
      setIsAuthenticated(false);
      router.replace("/login");
    };

    const checkAuth = async () => {
      const request = ++revision;
      try {
        const user = await fetchCurrentUser();
        if (!active || request !== revision) return;

        // 別のアカウントに変わっていたら以前の画面を再利用しない。
        if (!user || (owner !== undefined && user.userId !== owner)) {
          leave();
          return;
        }
        owner = user.userId;
        setError("");
        setIsAuthenticated(true);
      } catch {
        if (!active || request !== revision) return;
        setIsAuthenticated(false);
        setError("認証状態を確認できませんでした。");
      } finally {
        if (active && request === revision) setIsLoading(false);
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === logoutKey || event.key === null) leave();
    };
    const onVisible = () => {
      if (active && document.visibilityState === "visible") void checkAuth();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) onVisible();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisible);
    void checkAuth();

    return () => {
      active = false;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  // 認証状態の取得に失敗した場合
  if (error) {
    return <p role="alert">{error}</p>;
  }

  // 認証確認中、または未ログインの場合はページを表示しない
  if (isLoading || !isAuthenticated) {
    return <p>認証状態を確認しています...</p>;
  }

  // ログイン済みの場合のみ子コンポーネントを表示する
  return <>{children}</>;
}