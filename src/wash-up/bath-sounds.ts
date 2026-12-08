import { effectVolume } from '../audio-settings'
import showerRecording from '../../assets/bath/audio/shower.mp3'
import dispenser from '../../assets/bath/audio/dispenser.mp3'
import lather from '../../assets/bath/audio/lather.mp3'
import shampooLather from '../../assets/bath/audio/shampoo-lather.flac'
import scrub from '../../assets/bath/audio/scrub.mp3'
import towel from '../../assets/bath/audio/towel.mp3'
import rinse from '../../assets/bath/audio/rinse.mp3'
import leafRustle from '../../assets/bath/audio/dry-leaf.mp3'

const cues = {
  leaf: [leafRustle, .13],
  water: [rinse, .13],
  pour: [dispenser, .17],
  lather: [shampooLather, .40],
  soap: [lather, .13],
  scrub: [scrub, .12],
  dry: [towel, .16],
} as const

export function createBathSounds() {
  const clips = new Map<string, HTMLAudioElement>()
  let shower: HTMLAudioElement | undefined

  function play(cue: keyof typeof cues) {
    if (cue === 'water' && shower && !shower.paused) return
    const [source, level] = cues[cue]
    const volume = effectVolume(level * 2.5)
    if (!volume) return
    let clip = clips.get(source)
    if (!clip) {
      clip = new Audio(source)
      clips.set(source, clip)
    }
    if (clip.paused || cue === 'leaf') {
      clip.volume = volume
      clip.currentTime = 0
      void clip.play().catch(() => {})
    }
  }

  function startShower() {
    const volume = effectVolume(.45)
    if (!volume) return
    if (!shower) {
      shower = new Audio(showerRecording)
      shower.loop = true
    }
    shower.volume = volume
    if (shower.paused) void shower.play().catch(() => {})
  }

  function stopShower() {
    shower?.pause()
  }

  function stop() {
    stopShower()
    for (const clip of clips.values()) clip.pause()
  }

  return { play, startShower, stopShower, stop }
}
