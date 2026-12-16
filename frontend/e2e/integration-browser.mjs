// Adapters for the isolated HTTP test only. Requests use the real fetch API.
export const env = {apiBaseUrl: location.origin}
export const googleLoginEnabled = false
export const fetchAuthSession = async () => ({tokens:{accessToken:'fixture-a'}})
export const fetchUserAttributes = async () => ({nickname:'結合テスト'})
export const fetchCurrentUserEmail = async () => 'fixture@example.invalid'
export const useParams = () => ({id:location.pathname.split('/').pop()})
export const useSearchParams = () => new URLSearchParams(location.search)
export const usePathname = () => location.pathname
export const useRouter = () => ({
  push: href => location.assign(href),
  replace: href => location.replace(href)
})
const Link = 'a'
export default Link
