// HTTP結合テスト専用。画面と同じ接続先のAPIを呼び出し、一時DBのデータを読み書きする。
export const env = {apiBaseUrl: location.origin}
export const googleLoginEnabled = false
// テスト用の認証処理が識別できる利用者と、同期に使う表示名を返す。
export const fetchAuthSession = async () => ({tokens:{accessToken:'fixture-a'}})
export const fetchUserAttributes = async () => ({nickname:'結合テスト'})
export const fetchCurrentUserEmail = async () => 'fixture@example.invalid'
// 実際のURLから履歴IDや検索条件を取り出す。
export const useParams = () => ({id:location.pathname.split('/').pop()})
export const useSearchParams = () => new URLSearchParams(location.search)
export const usePathname = () => location.pathname
// ブラウザの標準機能で画面を移動し、履歴を追加する操作と置き換える操作を区別する。
export const useRouter = () => ({
  push: href => location.assign(href),
  replace: href => location.replace(href)
})
const Link = 'a'
export default Link
