import { parseInteger } from './storage'

/** 학점의 허용 범위: 1 이상의 정수 */
export const parseCredits = (text: string) => parseInteger(text, 1)

/** 고치기를 마쳤을 때의 학점. 잘못된 값이거나 손대지 않았으면 지금 값을 그대로 둔다 */
export function creditsAfterEdit({ text, opened, current }: { text: string; opened: string; current: number }): number {
  return text === opened ? current : (parseCredits(text) ?? current)
}
