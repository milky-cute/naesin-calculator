// 빌드 결과를 gh-pages 브랜치에 커밋하고 push한다. 하나라도 실패하면 멈춘다.
// `npm run deploy -- --dry-run`은 push 직전까지만 한다.
import { execFileSync, execSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { findBadEmails } from './emails.mjs'

const SOURCE = 'main'
const TARGET = 'gh-pages'
const dryRun = process.argv.includes('--dry-run')
const root = resolve(import.meta.dirname, '..')
const dist = join(root, 'dist')

class Stop extends Error {}

const git = (args, options = {}) => execFileSync('git', args, { cwd: root, encoding: 'utf8', ...options }).trim()
const run = command => execSync(command, { cwd: root, stdio: 'inherit' })

/** 브랜치가 가리키는 커밋. 없으면 null */
function tip(branch) {
  try {
    return git(['rev-parse', '--verify', '--quiet', `refs/heads/${branch}`])
  } catch {
    return null
  }
}

/** origin에 올라간 gh-pages 커밋을 받아 온다. origin이나 브랜치가 아직 없으면 null */
function remoteTip() {
  if (!git(['remote']).split(/\r?\n/).includes('origin')) return null
  if (git(['ls-remote', 'origin', `refs/heads/${TARGET}`]) === '') return null
  git(['fetch', '--quiet', 'origin', `refs/heads/${TARGET}`])
  return git(['rev-parse', 'FETCH_HEAD'])
}

function isAncestor(older, newer) {
  try {
    git(['merge-base', '--is-ancestor', older, newer])
    return true
  } catch {
    return false
  }
}

/** 이어서 커밋할 자리. 새로 받은 폴더나 다른 PC에서 배포한 뒤처럼 로컬이 뒤처졌으면 origin을 따른다 */
function parentCommit(local) {
  const remote = remoteTip()
  return remote && (!local || isAncestor(local, remote)) ? remote : local
}

/** gh-pages를 옮긴다. commit이 null이면 브랜치를 지운다 */
function moveTarget(commit) {
  const ref = `refs/heads/${TARGET}`
  if (commit) git(['update-ref', ref, commit])
  else git(['update-ref', '-d', ref])
}

/** 작업 폴더와 현재 브랜치를 건드리지 않고 dist를 gh-pages에 커밋한다 */
function commitDist(parent) {
  const temp = mkdtempSync(join(tmpdir(), 'naesin-deploy-'))
  try {
    const gitDir = resolve(root, git(['rev-parse', '--git-dir']))
    const options = { cwd: dist, env: { ...process.env, GIT_INDEX_FILE: join(temp, 'index') } }
    const at = [`--git-dir=${gitDir}`, `--work-tree=${dist}`, '-c', 'core.autocrlf=false']
    git([...at, 'add', '-A', '-f', '.'], options)
    const tree = git([...at, 'write-tree'], options)
    if (parent && git(['rev-parse', `${parent}^{tree}`]) === tree) {
      console.log('  빌드 결과가 지난 배포와 같아 새 커밋을 만들지 않았어요.')
      moveTarget(parent)
      return
    }
    const message = `deploy: ${git(['rev-parse', '--short', SOURCE])}`
    moveTarget(git(['commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', message]))
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

/** 이메일 검사에 걸리면 되돌아갈 자리 */
let previous = null

const steps = [
  [
    '커밋하지 않은 변경 확인',
    () => {
      const branch = git(['branch', '--show-current'])
      if (branch !== SOURCE) throw new Stop(`${SOURCE} 브랜치에서 실행해 주세요. 지금은 ${branch || '브랜치 없음'}이에요.`)
      const changes = git(['status', '--porcelain'])
      if (changes) throw new Stop(`커밋하지 않은 변경이 있어요.\n${changes}`)
    },
  ],
  ['테스트', () => run('npm test')],
  ['빌드', () => run('npm run build')],
  [
    `${TARGET}에 빌드 결과 커밋`,
    () => {
      for (const file of ['index.html', '.nojekyll']) {
        if (!existsSync(join(dist, file))) throw new Stop(`dist/${file}이 없어요.`)
      }
      previous = parentCommit(tip(TARGET))
      commitDist(previous)
    },
  ],
  [
    '커밋 이메일 검사',
    () => {
      const log = git(['log', '--format=%h %ae %ce', SOURCE, TARGET])
      const bad = findBadEmails(log)
      if (bad.length > 0) {
        // 잘못된 커밋을 남겨 두면 이메일을 고친 뒤의 배포도 계속 걸린다
        moveTarget(previous)
        throw new Stop(`noreply가 아닌 이메일이 있어요.\n${bad.join('\n')}`)
      }
      console.log(log.replace(/^/gm, '  '))
    },
  ],
]

try {
  for (const [i, [name, step]] of steps.entries()) {
    console.log(`\n[${i + 1}/${steps.length + 1}] ${name}`)
    step()
  }
  console.log(`\n[${steps.length + 1}/${steps.length + 1}] ${TARGET} push`)
  if (dryRun) console.log('  --dry-run이라 push하지 않고 끝냈어요.')
  else run(`git push origin ${TARGET}`)
} catch (e) {
  console.error(`\n배포를 멈췄어요. ${e.message}`)
  process.exitCode = 1
}
