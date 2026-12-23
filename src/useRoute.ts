import { useCallback, useEffect, useRef, useState } from 'react'
import { parseRoute, routeHash, type Route } from './lib/route'

/** 이 앱이 상세 창을 열면서 쌓은 기록이라는 표시. 있으면 닫을 때 뒤로 가면 된다 */
const OPENED = 'naesin-detail'

/** 주소의 # 뒤를 화면으로 쓴다. 뒤로 가기와 새로고침이 그대로 동작한다 */
export function useRoute() {
  const [hash, setHash] = useState(location.hash)
  const closing = useRef(false)

  useEffect(() => {
    const onChange = () => {
      closing.current = false
      setHash(location.hash)
    }
    window.addEventListener('popstate', onChange)
    window.addEventListener('hashchange', onChange)
    return () => {
      window.removeEventListener('popstate', onChange)
      window.removeEventListener('hashchange', onChange)
    }
  }, [])

  const go = useCallback((route: Route) => {
    const next = routeHash(route)
    if (next === location.hash) return
    // 상세 창을 연 채 다른 전형을 누르면 기록을 쌓지 않는다. 뒤로 가기 한 번에 목록으로 돌아간다
    if (route.detail !== null && parseRoute(location.hash).detail !== null) history.replaceState(history.state, '', next)
    else history.pushState(route.detail === null ? null : { [OPENED]: true }, '', next)
    setHash(next)
  }, [])

  const closeDetail = useCallback(() => {
    if (closing.current || parseRoute(location.hash).detail === null) return
    if (history.state?.[OPENED]) {
      closing.current = true
      history.back()
      return
    }
    // 상세 창 주소로 바로 들어왔으면 돌아갈 목록이 없다
    const next = routeHash({ tab: 'college', detail: null })
    history.replaceState(null, '', next)
    setHash(next)
  }, [])

  return { route: parseRoute(hash), go, closeDetail }
}
