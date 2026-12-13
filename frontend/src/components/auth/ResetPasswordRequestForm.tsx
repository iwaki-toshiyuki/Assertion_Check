"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { requestPasswordReset } from "@/lib/auth/reset-password";
import { getAuthErrorMessage } from "@/lib/auth/error-message";

// パスワード再設定のため、確認コードの送信先メールアドレスを受け付ける
export default function ResetPasswordRequestForm() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const goToConfirm = () => {
    router.push(`/password-reset/confirm?email=${encodeURIComponent(email)}`);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;

    setIsLoading(true);
    setError("");

    try {
      await requestPasswordReset(email);
      goToConfirm();
    } catch (error) {
      // 登録の有無を推測されないよう、未登録のメールアドレスでも送信できた場合と同じ画面へ進む
      if (error instanceof Error && error.name === "UserNotFoundException") {
        goToConfirm();
        return;
      }

      console.error("パスワード再設定の確認コード送信に失敗しました:", error);
      setError(getAuthErrorMessage(error, "resetPassword"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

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

      <button
        type="submit"
        disabled={isLoading}
        className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
      >
        {isLoading ? "送信中..." : "確認コードを送信"}
      </button>
    </form>
  );
}
