import { useEffect, useState } from 'react'
import { parseRoute, routeHash, type Route } from './lib/route'

/** 주소의 # 뒤를 화면으로 쓴다. 뒤로 가기와 새로고침이 그대로 동작한다 */
export function useRoute(): [Route, (route: Route, options?: { replace?: boolean }) => void] {
  const [hash, setHash] = useState(location.hash)

  useEffect(() => {
    const onChange = () => setHash(location.hash)
    window.addEventListener('popstate', onChange)
    window.addEventListener('hashchange', onChange)
    return () => {
      window.removeEventListener('popstate', onChange)
      window.removeEventListener('hashchange', onChange)
    }
  }, [])

  const go = (route: Route, { replace = false } = {}) => {
    const next = routeHash(route)
    if (next === location.hash) return
    if (replace) history.replaceState(null, '', next)
    else history.pushState(null, '', next)
    setHash(next)
  }
  return [parseRoute(hash), go]
}
