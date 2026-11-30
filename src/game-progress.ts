export const gameOrder = ['go-grow-glow', 'fried-rice', 'basketball', 'wash-up', 'brush-teeth', 'dress-up'] as const
export type Game = typeof gameOrder[number]

export function canPlayGame(game: Game, earned: readonly Game[]) {
  return earned.includes(game) || gameOrder.slice(0, gameOrder.indexOf(game)).every(previous => earned.includes(previous))
}

export function nextGamePath(game: Game, earned: readonly Game[]) {
  const next = gameOrder[gameOrder.indexOf(game) + 1]
  const completed = [...earned, game]
  const firstUnfinished = gameOrder.find(id => !completed.includes(id))
  if (!firstUnfinished) return '/#awards'
  return `/${next && canPlayGame(next, completed) ? next : firstUnfinished}/`
}

export function readProgress<T>(key: string): T | undefined {
  try { return JSON.parse(localStorage.getItem('sunday.progress.' + key) ?? 'null') ?? undefined }
  catch { return undefined }
}

export function saveProgress(key: string, value: unknown) {
  try { localStorage.setItem('sunday.progress.' + key, JSON.stringify(value)) }
  catch { /* The game still works without browser storage. */ }
}

export function hasBadge(game: Game) {
  return readProgress('badge.' + game) === true
}

export function gameEntryHref(href: string, earned: boolean) {
  return earned ? href + '?replay=1' : href
}

export function prepareReplay(game: Game, key = 'sunday.progress.' + game) {
  const url = new URL(window.location.href)
  if (url.searchParams.get('replay') !== '1') return
  if (hasBadge(game)) {
    try { localStorage.removeItem(key) }
    catch { /* Storage can be unavailable. */ }
  }
  url.searchParams.delete('replay')
  window.history.replaceState(window.history.state, '', url)
}

export function awardBadge(game: Game) {
  if (hasBadge(game)) return
  saveProgress('badge.' + game, true)
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('sunday-badge'))
}
