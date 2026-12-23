import { useRef, useState } from 'react'
import { parseData } from '../lib/storage'
import type { AppData } from '../lib/types'
import type { Confirmation } from './ConfirmDialog'

interface Props {
  data: AppData
  confirm(confirmation: Confirmation): void
  /** false면 저장하지 못해 아무것도 바꾸지 않았다는 뜻이다 */
  onImport(data: AppData): boolean
  onReset(): void
}

function download(href: string, name: string) {
  const a = document.createElement('a')
  a.href = href
  a.download = name
  a.click()
}

/** 이 기기의 날짜로 YYYY-MM-DD */
function today() {
  const d = new Date()
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-')
}

export function DataControls({ data, confirm, onImport, onReset }: Props) {
  const file = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)
  const [drawing, setDrawing] = useState(false)
  const say = (text: string, error = false) => setMessage({ text, error })

  const exportFile = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    download(url, `naesin-${today()}.json`)
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    say('백업 파일을 내보냈어요.')
  }

  const importFile = async (selected: File) => {
    let text: string
    try {
      text = await selected.text()
    } catch {
      return say('불러오지 못했어요. 파일을 열 수 없어요. 지금 성적은 그대로예요.', true)
    }
    const parsed = parseData(text)
    if (!parsed.ok) return say(`불러오지 못했어요. ${parsed.reason} 지금 성적은 그대로예요.`, true)
    confirm({
      title: '백업 파일을 불러올까요?',
      body: `지금 성적과 대학 목록을 모두 바꿉니다. 파일에는 ${parsed.data.courses.length}과목과 대학 ${parsed.data.college.list.length}곳이 있어요.`,
      confirmLabel: '불러오기',
      onConfirm: () => {
        if (onImport(parsed.data)) say('백업 파일을 불러왔어요.')
        else say('불러오지 못했어요. 브라우저의 저장 공간이 모자라요. 지금 성적과 대학 목록은 그대로예요.', true)
      },
    })
  }

  const reset = () =>
    confirm({
      title: '모두 초기화할까요?',
      body: '입력한 성적, 예측, 목표, 대학 목록, 수능 예상 등급을 지우고 기본 과목으로 돌아가요. 되돌릴 수 없으니 필요하면 먼저 내보내세요.',
      confirmLabel: '초기화',
      onConfirm: () => {
        onReset()
        say('기본 과목으로 초기화했어요.')
      },
    })

  const savePng = async () => {
    const node = document.getElementById('summary')
    if (!node) return
    setDrawing(true)
    try {
      // 280kB라서 버튼을 누를 때만 내려받는다
      const { toPng } = await import('html-to-image')
      const url = await toPng(node, {
        pixelRatio: 2,
        backgroundColor: getComputedStyle(document.body).backgroundColor,
        style: { margin: '0' },
      })
      download(url, 'naesin-summary.png')
      say('요약을 이미지로 저장했어요.')
    } catch {
      say('이미지를 만들지 못했어요. 새로고침한 뒤 다시 시도하거나 화면을 캡처해 주세요.', true)
    } finally {
      setDrawing(false)
    }
  }

  return (
    <section id="data" aria-labelledby="data-title">
      <h2 id="data-title">저장과 백업</h2>
      <div className="backup">
        <div className="backup-buttons">
          <button type="button" className="primary" onClick={exportFile}>
            내보내기
          </button>
          <button type="button" onClick={() => file.current?.click()}>
            불러오기
          </button>
        </div>
        <p>
          성적은 이 기기의 브라우저에만 저장돼요. 브라우저가 데이터를 지울 수 있으니 가끔 내보내기로 백업하세요. 다른 기기에서는
          불러오기로 옮길 수 있어요.
        </p>
      </div>
      <input
        ref={file}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={e => {
          const selected = e.target.files?.[0]
          e.target.value = ''
          if (selected) void importFile(selected)
        }}
      />
      <div className="backup-buttons">
        <button type="button" disabled={drawing} onClick={() => void savePng()}>
          {drawing ? '이미지 만드는 중' : '요약을 PNG로 저장'}
        </button>
        <button type="button" className="danger" onClick={reset}>
          초기화
        </button>
      </div>
      <p className={message?.error ? 'message error' : 'message'} role="status">
        {message?.text}
      </p>
    </section>
  )
}
