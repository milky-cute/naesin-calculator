/** 소수 둘째 자리로 반올림한다. 1.075처럼 이진수로 조금 작게 저장된 값도 올라가게 1e-6의 여유를 둔다 */
const round2 = (n: number) => (Math.round(n * 100 + 1e-6) / 100).toFixed(2)

export function formatAverage(n: number | null): string {
  return n === null ? '–' : round2(n)
}

/** 부호를 붙인 차이. 반올림해서 0이면 부호를 쓰지 않는다 */
export function formatDiff(n: number | null): string {
  if (n === null) return '–'
  const text = round2(Math.abs(n))
  if (text === '0.00') return text
  return (n > 0 ? '+' : '−') + text
}
