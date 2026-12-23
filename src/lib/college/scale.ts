/** 1등급이 0%, 끝이 100%인 눈금. 끝은 값을 모두 담는 정수 등급이고 적어도 3등급이다 */
export function gradeScale(values: number[]): { max: number; percent(value: number): number } {
  const max = Math.max(3, ...values.map(Math.ceil))
  return { max, percent: value => ((value - 1) / (max - 1)) * 100 }
}
