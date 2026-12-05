import { effectVolume } from '../audio-settings'
import bite from '../../assets/fried-rice/audio/bite.mp3'
import cabinetClose from '../../assets/fried-rice/audio/cabinet-close.mp3'
import cabinetOpen from '../../assets/fried-rice/audio/cabinet-open.mp3'
import chop from '../../assets/fried-rice/audio/carrot-cut.mp3'
import place from '../../assets/fried-rice/audio/soft-table-tap.flac'
import crack from '../../assets/fried-rice/audio/eggshell-crack.flac'
import pour from '../../assets/fried-rice/audio/oil-pour.flac'
import sizzle from '../../assets/fried-rice/audio/pan-sizzle-loop.flac'
import pickup from '../../assets/fried-rice/audio/utensil-pickup.mp3'
import stir from '../../assets/fried-rice/audio/utensil-scrape.mp3'
import scoop from '../../assets/fried-rice/audio/spoon-scoop.mp3'
import salt from '../../assets/fried-rice/audio/salt-shake.mp3'
import pepper from '../../assets/fried-rice/audio/pepper-shake.mp3'

const sounds = {
  cabinetOpen,
  cabinetClose,
  pickup,
  place,
  chop,
  pour,
  crack,
  stir,
  scoop,
  salt,
  pepper,
  bite,
} as const

const audioBySource = new Map<string, HTMLAudioElement>()

export function fryingSound() {
  const volume = effectVolume(.24)
  let context: AudioContext | undefined
  let loading: Promise<void> | undefined
  return {
    play() {
      if (!volume) return
      const audio = context ??= new AudioContext()
      if (audio.state !== 'running') void audio.resume().catch(() => {})
      loading ??= fetch(sizzle)
        .then(response => {
          if (!response.ok) throw new Error('Could not load the cooking sizzle')
          return response.arrayBuffer()
        })
        .then(bytes => audio.decodeAudioData(bytes))
        .then(buffer => {
          if (audio.state === 'closed') return
          const loop = audio.createBufferSource()
          const gain = audio.createGain()
          gain.gain.value = volume
          loop.buffer = buffer
          loop.loop = true
          loop.connect(gain).connect(audio.destination)
          loop.start()
        })
        .catch(() => { loading = undefined })
    },
    pause() {
      if (context) void context.suspend().catch(() => {})
    },
    dispose() {
      if (context) void context.close().catch(() => {})
    },
  }
}

export function playKitchenSound(cue: keyof typeof sounds) {
  const level = cue === 'crack' ? .65 : cue === 'place' || cue === 'pour' ? .18 : cue === 'scoop' || cue === 'bite' ? .60 : .42
  const volume = effectVolume(level)
  if (!volume) return
  const source = sounds[cue]
  let audio = audioBySource.get(source)
  if (!audio) {
    audio = new Audio(source)
    audioBySource.set(source, audio)
  }

  audio.volume = volume
  audio.currentTime = 0
  void audio.play().catch(() => {})
}
