import { execFile, execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test as base } from 'vitest'

const GOOD = '1+tester@users.noreply.github.com'
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim()
/** 배포는 몇 초 걸리므로 테스트끼리 동시에 돌 수 있게 비동기로 실행한다 */
const deploy = (cwd, ...args) =>
  new Promise(done => {
    execFile(process.execPath, ['scripts/deploy.mjs', ...args], { cwd }, (error, stdout, stderr) =>
      done({ code: error ? error.code : 0, output: stdout + stderr }),
    )
  })
const identify = (cwd, email = GOOD) => {
  git(cwd, 'config', 'user.name', 'tester')
  git(cwd, 'config', 'user.email', email)
}
/** 사이트 내용을 바꾸고 커밋한다 */
const change = (cwd, text) => {
  writeFileSync(join(cwd, 'content.txt'), text)
  git(cwd, 'add', '-A')
  git(cwd, 'commit', '-qm', text)
}

/** 테스트와 빌드를 흉내만 내는 작은 저장소와, 파일로 된 가짜 origin */
function setup() {
  const temp = mkdtempSync(join(tmpdir(), 'naesin-deploy-test-'))
  const repo = join(temp, 'repo')
  mkdirSync(join(repo, 'scripts'), { recursive: true })
  for (const f of ['deploy.mjs', 'emails.mjs']) cpSync(join(import.meta.dirname, f), join(repo, 'scripts', f))
  writeFileSync(join(repo, '.gitignore'), 'dist\n')
  writeFileSync(join(repo, 'package.json'), JSON.stringify({ type: 'module', scripts: { test: 'node -e 0', build: 'node build.mjs' } }))
  writeFileSync(
    join(repo, 'build.mjs'),
    `import fs from 'node:fs'
fs.mkdirSync('dist', { recursive: true })
fs.copyFileSync('content.txt', 'dist/index.html')
fs.writeFileSync('dist/.nojekyll', '')`,
  )
  git(temp, 'init', '-q', '--bare', '-b', 'main', 'origin.git')
  git(repo, 'init', '-q', '-b', 'main')
  identify(repo)
  git(repo, 'remote', 'add', 'origin', join(temp, 'origin.git'))
  change(repo, 'one')
  git(repo, 'push', '-q', 'origin', 'main')
  return temp
}

const test = base.extend({
  temp: async ({}, use) => {
    const temp = setup()
    await use(temp)
    rmSync(temp, { recursive: true, force: true, maxRetries: 5 })
  },
})

test.concurrent('배포하면 빌드 결과가 origin의 gh-pages에 올라가고, --dry-run은 올리지 않는다', async ({ temp, expect }) => {
  const repo = join(temp, 'repo')
  expect((await deploy(repo, '--dry-run')).code).toBe(0)
  expect(git(repo, 'ls-remote', 'origin', 'gh-pages')).toBe('')
  expect((await deploy(repo)).code).toBe(0)
  expect(git(join(temp, 'origin.git'), 'show', 'gh-pages:index.html')).toBe('one')
}, 60_000)

test.concurrent('이메일 검사에 걸려도, 이메일을 고치면 다음 배포가 된다', async ({ temp, expect }) => {
  const repo = join(temp, 'repo')
  identify(repo, 'me@example.com')
  const first = await deploy(repo)
  expect(first.code).toBe(1)
  expect(first.output).toContain('me@example.com')
  identify(repo)
  expect(await deploy(repo)).toMatchObject({ code: 0 })
}, 60_000)

test.concurrent('새로 받은 폴더에서도 지난 배포에 이어서 올린다', async ({ temp, expect }) => {
  expect((await deploy(join(temp, 'repo'))).code).toBe(0)
  git(temp, 'clone', '-q', 'origin.git', 'fresh')
  const fresh = join(temp, 'fresh')
  identify(fresh)
  change(fresh, 'two')
  expect(await deploy(fresh)).toMatchObject({ code: 0 })
  expect(git(join(temp, 'origin.git'), 'show', 'gh-pages:index.html')).toBe('two')
  expect(git(join(temp, 'origin.git'), 'rev-list', '--count', 'gh-pages')).toBe('2')

  // 처음 폴더의 gh-pages는 이제 뒤처져 있다
  const repo = join(temp, 'repo')
  git(repo, 'pull', '-q', 'origin', 'main')
  change(repo, 'three')
  expect(await deploy(repo)).toMatchObject({ code: 0 })
  expect(git(join(temp, 'origin.git'), 'show', 'gh-pages:index.html')).toBe('three')
}, 60_000)
