const NOREPLY = /^\S+@users\.noreply\.github\.com$/

/**
 * `git log --format='%h %ae %ce'`에서 작성자나 커미터가 GitHub noreply 주소가 아닌 줄을 찾는다.
 * @param {string} log
 * @returns {string[]}
 */
export function findBadEmails(log) {
  return log
    .split(/\r?\n/)
    .filter(line => line.trim() !== '')
    .filter(line => {
      const [, author = '', committer = ''] = line.split(' ')
      return !NOREPLY.test(author) || !NOREPLY.test(committer)
    })
}
