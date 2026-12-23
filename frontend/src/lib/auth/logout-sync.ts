// 認証情報を含めず、同じオリジンの別タブにログアウト完了を通知する。
export const logoutKey = "assertion-check:logout";

export function notifyLogout() {
  try {
    localStorage.setItem(logoutKey, String(Date.now()));
  } catch {
    // ストレージが使えない場合もログアウトを完了し、別タブは再表示時に確認する。
  }
}
