"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { updateUserAttributes } from "aws-amplify/auth";
import GoogleAuthOption from "@/components/auth/GoogleAuthOption";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loginUser, signInWithGoogle } from "@/lib/auth/login";
import { DisplayNameRequiredError, syncDbUser } from "@/lib/api/users";
import { fetchCurrentUser } from "@/lib/auth/current-user";
import { getAuthErrorMessage } from "@/lib/auth/error-message";
import PasswordInput from "@/components/auth/PasswordInput";

type AuthStatus = "checking" | "signedOut" | "needsDisplayName" | "syncing" | "syncError" | "redirecting" | "authError";

// ログインフォームの表示・入力管理・送信処理を担当する
export default function LoginForm() {
  const router = useRouter();

  // フォームの入力値を管理する
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  // 認証状態を管理する
  const [authStatus, setAuthStatus] = useState<AuthStatus>("checking");

  // エラーメッセージを管理する
  const [error, setError] = useState("");
  const [linkAfterLogin, setLinkAfterLogin] = useState(false);

  // パスワード再設定の完了メッセージを管理する
  const [notice, setNotice] = useState("");

  // 二重送信を防止する
  const isSubmittingRef = useRef(false);

  // ログイン処理中の表示を管理する
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isActive = true;

    // ログイン済みユーザーのDB連携を確認する
    const checkAuth = async () => {
      try {
        const user = await fetchCurrentUser();

        if (!isActive) return;

        if (!user) {
          // Cognitoが認証を拒否した場合も、戻り先で次に取れる操作を案内する。
          const query = new URLSearchParams(window.location.search);
          if (query.get("passwordReset") === "done") {
            setNotice("パスワードを再設定しました。新しいパスワードでログインしてください。");
          }
          if (query.has("error")) {
            const description = query.get("error_description") ?? "";
            if (description.includes("Sign in with email first to request Google account linking.")) {
              // 既存アカウントで本人確認したあと、マイページと同じ連携処理を案内する。
              setLinkAfterLogin(true);
            } else if (description.includes("Google signup is limited to test accounts.")) {
              setError("Googleでの登録は現在テスト中です。メールアドレスとパスワードでの登録をご利用ください。");
            } else {
              setError("Googleログインを完了できませんでした。もう一度お試しください。");
            }
          }
          setAuthStatus("signedOut");
          return;
        }

        setAuthStatus("syncing");

        try {
          await syncDbUser();

          if (!isActive) return;

          setAuthStatus("redirecting");
          router.replace("/");
        } catch (error) {
          if (!isActive) return;

          // Googleで初めて登録するユーザーは、DB連携の前に表示名を設定する。
          if (error instanceof DisplayNameRequiredError) {
            setAuthStatus("needsDisplayName");
            return;
          }

          console.error("DB連携に失敗しました:", error);
          setError("DBユーザーの連携に失敗しました。再試行してください。");
          setAuthStatus("syncError");
        }
      } catch (error) {
        if (!isActive) return;

        console.error("認証状態の確認に失敗しました:", error);
        setError("認証状態を確認できませんでした。");
        setAuthStatus("authError");
      }
    };

    void checkAuth();

    return () => {
      isActive = false;
    };
  }, [router]);

  // DB連携を再試行する
  const handleRetrySync = async () => {
    if (isSubmittingRef.current) return;

    isSubmittingRef.current = true;
    setError("");
    setAuthStatus("syncing");

    try {
      await syncDbUser();

      setAuthStatus("redirecting");
      router.replace(linkAfterLogin ? "/mypage#google-account-link" : "/");
    } catch (error) {
      console.error("DB連携の再試行に失敗しました:", error);
      setError("DBユーザーの連携に失敗しました。再試行してください。");
      setAuthStatus("syncError");
    } finally {
      isSubmittingRef.current = false;
    }
  };

  // ログインボタンを押したときの処理
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmittingRef.current || authStatus !== "signedOut") return;

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setError("");
    setNotice("");

    try {
      // Cognitoにログインをリクエストする
      const result = await loginUser({ email, password });

      if (result.isSignedIn) {
        setAuthStatus("syncing");

        try {
          // Cognitoログイン成功後、DBユーザーを取得・作成する
          await syncDbUser();

          setAuthStatus("redirecting");
          router.replace(linkAfterLogin ? "/mypage#google-account-link" : "/");
        } catch (error) {
          console.error("DB連携に失敗しました:", error);
          setError("ログインには成功しましたが、DB連携に失敗しました。再試行してください。");
          setAuthStatus("syncError");
        }

        return;
      }

      // 追加の認証手順が必要な場合
      if (result.nextStep.signInStep === "CONFIRM_SIGN_UP") {
        setAuthStatus("redirecting");
        router.push(`/signup/confirm?email=${encodeURIComponent(email)}`);
        return;
      }

      setError("追加の認証手順が必要です。");
    } catch (error) {
      console.error("ログインに失敗しました:", error);

      setError(getAuthErrorMessage(error, "login"));
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  async function handleGoogleLogin() {
    if (isSubmittingRef.current || authStatus !== "signedOut") return;

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setError("");

    try {
      await signInWithGoogle();
    } catch {
      setError("Googleログインを開始できませんでした。もう一度お試しください。");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleSaveDisplayName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmittingRef.current || authStatus !== "needsDisplayName") return;

    const nickname = displayName.trim();
    if (!nickname || nickname.length > 20) {
      setError("表示名は1文字以上、20文字以内で入力してください。");
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setError("");

    try {
      // 次回ログインでも同じ表示名が使えるよう、DB連携より先にCognitoへ保存する。
      const result = await updateUserAttributes({ userAttributes: { nickname } });
      if (result.nickname?.nextStep.updateAttributeStep !== "DONE") {
        setError("表示名を設定できませんでした。もう一度お試しください。");
        return;
      }
    } catch {
      setError("表示名を保存できませんでした。もう一度お試しください。");
      return;
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }

    await handleRetrySync();
  }

  if (authStatus === "needsDisplayName") {
    return (
      <form onSubmit={handleSaveDisplayName} className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">表示名を設定</h2>
        <div>
          <label htmlFor="display-name" className="mb-2 block font-semibold text-gray-800">
            表示名
          </label>
          <input
            id="display-name"
            autoComplete="nickname"
            aria-describedby="display-name-help"
            required
            maxLength={20}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base text-gray-900 focus:border-emerald-500"
          />
          <p id="display-name-help" className="mt-1 text-sm text-gray-700">
            アサーションCheckで使う名前を20文字以内で入力してください。
          </p>
        </div>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={isSubmitting || !displayName.trim()}
          className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          {isSubmitting ? "保存中..." : "保存してはじめる"}
        </button>
      </form>
    );
  }

  // 初回の認証状態確認中
  if (authStatus === "checking") {
    return <p className="text-gray-800">ログイン状態を確認しています...</p>;
  }

  // DB連携中
  if (authStatus === "syncing") {
    return <p className="text-gray-800">ユーザー情報を確認しています...</p>;
  }

  // 画面遷移中
  if (authStatus === "redirecting") {
    return <p className="text-gray-800">画面を移動しています...</p>;
  }

  // DB連携失敗時は再試行ボタンを表示する
  if (authStatus === "syncError") {
    return (
      <div className="space-y-4">
        <p role="alert" className="text-red-700">
          {error}
        </p>

        <button
          type="button"
          onClick={handleRetrySync}
          className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700"
        >
          DB連携を再試行
        </button>
      </div>
    );
  }

  // 認証状態の確認自体に失敗した場合
  if (authStatus === "authError") {
    return (
      <p role="alert" className="text-red-700">
        {error}
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* エラーメッセージ */}
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {/* パスワード再設定の完了メッセージ */}
      {notice && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
        >
          {notice}
        </p>
      )}

      <GoogleAuthOption
        label="Googleでログイン"
        disabled={isSubmitting}
        onClick={handleGoogleLogin}
      />

      {linkAfterLogin && (
        <div role="status" className="space-y-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
          <p className="font-semibold">このメールアドレスはすでに登録されています</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>下のフォームで、登録済みのメールアドレスとパスワードを入力してログインしてください。</li>
            <li>ログイン後に開くマイページで「Googleアカウントを連携」を押してください。</li>
          </ol>
          <p>連携が完了すると、次回から「Googleでログイン」が使えます。</p>
        </div>
      )}
      <h2 className="font-semibold text-gray-900">メールアドレスでログイン</h2>

      {/* メールアドレス入力 */}
      <div>
        <label
          htmlFor="email"
          className="mb-2 block text-sm font-semibold text-gray-800"
        >
          メールアドレス
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
        />
      </div>

      {/* 共通の入力欄を使い、ログイン時もパスワードの表示を切り替えられるようにする。 */}
      <PasswordInput
        id="password"
        label="パスワード"
        value={password}
        onChange={setPassword}
        autoComplete="current-password"
      />

      {/* パスワードを忘れた場合の再設定画面へのリンク */}
      <p className="-mt-2 text-right text-sm">
        <Link
          href="/password-reset"
          className="font-semibold text-emerald-700 hover:underline"
        >
          パスワードをお忘れの方
        </Link>
      </p>

      {/* ログインボタン */}
      <button
        type="submit"
        disabled={authStatus !== "signedOut" || isSubmitting}
        className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
      >
        {isSubmitting ? "ログイン中..." : "ログイン"}
      </button>

    </form>
  );
}