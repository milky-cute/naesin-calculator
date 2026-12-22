import { useEffect, useState } from 'react'
import { THEME_KEY } from './lib/storage'

export type Theme = 'system' | 'light' | 'dark'

const darkQuery = matchMedia('(prefers-color-scheme: dark)')

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    return saved === 'light' || saved === 'dark' ? saved : 'system'
  } catch {
    return 'system'
  }
}

function applyTheme(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && darkQuery.matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

export function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setTheme] = useState(() => {
    const saved = readTheme()
    applyTheme(saved)
    return saved
  })

  useEffect(() => {
    applyTheme(theme)
    const onChange = () => applyTheme(theme)
    darkQuery.addEventListener('change', onChange)
    return () => darkQuery.removeEventListener('change', onChange)
  }, [theme])

  return [
    theme,
    next => {
      setTheme(next)
      try {
        if (next === 'system') localStorage.removeItem(THEME_KEY)
        else localStorage.setItem(THEME_KEY, next)
      } catch {
        // 저장소가 막혀 있어도 이번 화면의 테마는 바뀐다. 저장 실패 안내는 App이 한다.
      }
    },
  ]
}
