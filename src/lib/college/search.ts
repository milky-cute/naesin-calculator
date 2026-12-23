import { universities, type University } from './data'

const LIMIT = 10
const INITIALS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
/** 한글 자판은 잇달아 친 자음을 겹받침 글자로 합친다 */
const CLUSTERS: Record<string, string> = {
  ㄳ: 'ㄱㅅ',
  ㄵ: 'ㄴㅈ',
  ㄶ: 'ㄴㅎ',
  ㄺ: 'ㄹㄱ',
  ㄻ: 'ㄹㅁ',
  ㄼ: 'ㄹㅂ',
  ㄽ: 'ㄹㅅ',
  ㄾ: 'ㄹㅌ',
  ㄿ: 'ㄹㅍ',
  ㅀ: 'ㄹㅎ',
  ㅄ: 'ㅂㅅ',
}

const normalize = (text: string) => text.replace(/\s/g, '').toLowerCase()

/** 한글은 초성으로, 나머지 글자는 그대로 */
const toInitials = (text: string) =>
  text.replace(/[가-힣]/g, ch => INITIALS[Math.floor((ch.charCodeAt(0) - 0xac00) / 588)])

/** 0 같음, 1 앞부분이 같음, 2 들어 있음 */
function rank(texts: string[], query: string): number | null {
  if (texts.includes(query)) return 0
  if (texts.some(t => t.startsWith(query))) return 1
  return texts.some(t => t.includes(query)) ? 2 : null
}

export function searchUniversities(query: string, all: readonly University[] = universities): University[] {
  const text = normalize(query).replace(/[ㄳㄵㄶㄺ-ㅀㅄ]/g, ch => CLUSTERS[ch] ?? ch)
  if (text === '') return []
  const byInitials = [...text].every(ch => INITIALS.includes(ch))
  return all
    .flatMap(university => {
      const texts = [university.name, ...university.aliases].map(normalize)
      const r = rank(byInitials ? texts.map(toInitials) : texts, text)
      return r === null ? [] : [{ university, r }]
    })
    .sort(
      (a, b) =>
        a.r - b.r ||
        a.university.name.length - b.university.name.length ||
        a.university.name.localeCompare(b.university.name, 'ko'),
    )
    .slice(0, LIMIT)
    .map(({ university }) => university)
}

/** '강'을 치는 도중의 '가'처럼 글자가 완성되기 전에는 맞는 대학이 잠깐 없을 수 있다. 그동안 직전 결과를 보여준다 */
export function keepWhileComposing(found: University[], previous: University[], composing: boolean): University[] {
  return composing && found.length === 0 ? previous : found
}
