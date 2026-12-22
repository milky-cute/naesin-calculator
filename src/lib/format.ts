export function formatAverage(n: number | null): string {
  return n === null ? '–' : n.toFixed(2)
}

/** 부호를 붙인 차이. 반올림해서 0이면 부호를 쓰지 않는다 */
export function formatDiff(n: number | null): string {
  if (n === null) return '–'
  const text = Math.abs(n).toFixed(2)
  if (text === '0.00') return text
  return (n > 0 ? '+' : '−') + text
}
