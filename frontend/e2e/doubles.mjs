// 画面部品のテスト専用。認証やユーザー取得の結果を固定し、外部アカウントを使わずに操作を再現する。
export const env = { apiBaseUrl: location.origin }
export const googleLoginEnabled = true
export const fetchAuthSession = async () => ({tokens:{accessToken:'fixture'}})
export const syncDbUser = async () => ({username:'検証ユーザー',createdAt:'2026-01-01'})
// クエリでメールの種類を切り替え、Google連携ボタンの表示条件を検証できるようにする。
export const fetchCurrentUserEmail = async () => location.search.includes('nongmail') ? 'fixture@example.invalid' : 'fixture.test@gmail.com'
export const logoutUser = async () => { document.body.dataset.loggedOut='yes' }
export const useSearchParams = () => new URLSearchParams(location.search)
export const useParams = () => ({id:'42'})
export const usePathname = () => location.pathname
// ルーターに渡されたURLを画面に記録し、ページを離れずに遷移先を確認できるようにする。
const navigate = href => { document.body.dataset.destination=href }
const router = {push:navigate,replace:navigate,refresh(){}}
export const useRouter = () => router
const Link = 'a'
export default Link
export const fetchCurrentUser = async () => location.pathname === '/protected' ? {userId:sessionStorage.getItem('owner') || 'A'} : null
export class DisplayNameRequiredError extends Error {}
// メール確認を求める登録結果を返し、テスト用コードの一致で自動ログインへ進める。
export const registerUser = async () => ({nextStep:{signUpStep:'CONFIRM_SIGN_UP'}})
export const confirmUserSignUp = async ({confirmationCode}) => ({
  isSignUpComplete:confirmationCode==='123456',nextStep:{signUpStep:'COMPLETE_AUTO_SIGN_IN'}
})
export const loginUser = async () => ({isSignedIn:true})
export const autoLoginUser = loginUser
// Google認証や確認メールの送信を開始した印を残し、呼び出しの有無をテスト側で確認する。
export const signInWithGoogle = async () => {document.body.dataset.provider='Google'}
export const requestPasswordReset = async () => {document.body.dataset.requested='yes'}
export const confirmPasswordReset = async ({confirmationCode}) => {
  if(confirmationCode!=='123456')throw Error('Invalid fixture code')
}
export const updateUserAttributes = async () => ({})
export const resendConfirmationCode = async () => ({})
export const isGoogleAccountAlreadyRegistered = () => false
export const getAuthErrorMessage = () => '確認エラー'
