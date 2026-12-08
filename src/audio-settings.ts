import retrySound from '../assets/pantry/audio/effects/tray-retry.mp3'

export { retrySound }

export function playRetrySound() {
  playEffect(retrySound, .38)
}

export const defaultVolumes = { music: 100, effects: 100 }
export type AudioChannel = keyof typeof defaultVolumes

export function readVolume(channel: AudioChannel) {
  try {
    const saved = localStorage.getItem('sunday-volume-' + channel)
    if (saved !== null) {
      const value = Number(saved)
      if (Number.isFinite(value) && value >= 0 && value <= 100) return value
    }
    if (channel === 'music' && localStorage.getItem('sunday-background-music') === 'off') return 0
  } catch { /* Storage is optional. */ }
  return defaultVolumes[channel]
}

let volumes: typeof defaultVolumes | undefined
function currentVolumes() {
  return volumes ??= { music: readVolume('music'), effects: readVolume('effects') }
}

export function audioVolume(channel: AudioChannel) {
  return currentVolumes()[channel]
}

export function setAudioVolume(channel: AudioChannel, value: number) {
  currentVolumes()[channel] = value
  try { localStorage.setItem('sunday-volume-' + channel, String(value)) }
  catch { /* Keep the setting in memory for this visit. */ }
  window.dispatchEvent(new Event('sunday-volume-change'))
}

if (typeof window !== 'undefined') {
  window.addEventListener('pageshow', event => {
    if (event.persisted) volumes = undefined
  })
}

export function playEffect(source: string, level: number) {
  const volume = effectVolume(level)
  if (!volume) return
  const clip = new Audio(source)
  clip.volume = volume
  void clip.play().catch(() => {})
}

export function effectVolume(level: number) {
  return level * audioVolume('effects') / 100
}
