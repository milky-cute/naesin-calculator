import { useCallback, useSyncExternalStore } from 'react'

/** 화면 폭이 rem 이상인지. 폭이 바뀌면 다시 그린다 */
export function useMinWidth(rem: number): boolean {
  const query = `(min-width: ${rem}rem)`
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches)
}
