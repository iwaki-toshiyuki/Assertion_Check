// Only used by the isolated component bundle. No credentials or remote services.
export const env = { apiBaseUrl: location.origin }
export const googleLoginEnabled = true
export const fetchAuthSession = async () => ({tokens:{accessToken:'fixture'}})
export const syncDbUser = async () => ({username:'検証ユーザー',createdAt:'2026-01-01'})
export const fetchCurrentUserEmail = async () => location.search.includes('nongmail') ? 'fixture@example.invalid' : 'fixture.test@gmail.com'
export const logoutUser = async () => { document.body.dataset.loggedOut='yes' }
export const useSearchParams = () => new URLSearchParams(location.search)
export const useParams = () => ({id:'42'})
export const usePathname = () => location.pathname
const navigate = href => { document.body.dataset.destination=href }
export const useRouter = () => ({push:navigate,replace:navigate,refresh(){}})
const Link = 'a'
export default Link
export const fetchCurrentUser = async () => null
export class DisplayNameRequiredError extends Error {}
export const registerUser = async () => ({nextStep:{signUpStep:'CONFIRM_SIGN_UP'}})
export const confirmUserSignUp = async ({confirmationCode}) => ({
  isSignUpComplete:confirmationCode==='123456',nextStep:{signUpStep:'COMPLETE_AUTO_SIGN_IN'}
})
export const loginUser = async () => ({isSignedIn:true})
export const autoLoginUser = loginUser
export const signInWithGoogle = async () => {document.body.dataset.provider='Google'}
export const requestPasswordReset = async () => {document.body.dataset.requested='yes'}
export const confirmPasswordReset = async ({confirmationCode}) => {
  if(confirmationCode!=='123456')throw Error('Invalid fixture code')
}
export const updateUserAttributes = async () => ({})
export const resendConfirmationCode = async () => ({})
export const isGoogleAccountAlreadyRegistered = () => false
export const getAuthErrorMessage = () => '確認エラー'
