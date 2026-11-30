import { effectVolume } from '../audio-settings'
import bite from '../../assets/fried-rice/audio/bite.mp3'
import cabinetClose from '../../assets/fried-rice/audio/cabinet-close.mp3'
import cabinetOpen from '../../assets/fried-rice/audio/cabinet-open.mp3'
import chop from '../../assets/fried-rice/audio/carrot-cut.mp3'
import place from '../../assets/fried-rice/audio/dish-set-down.mp3'
import crack from '../../assets/fried-rice/audio/egg-crack.mp3'
import pour from '../../assets/fried-rice/audio/liquid-pour.mp3'
import heat from '../../assets/fried-rice/audio/pan-sizzle.mp3'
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
  heat,
  crack,
  stir,
  scoop,
  salt,
  pepper,
  bite,
} as const

const audioBySource = new Map<string, HTMLAudioElement>()

export function playKitchenSound(cue: keyof typeof sounds, loop = false) {
  const level = cue === 'heat' ? (loop ? .32 : .40) : cue === 'scoop' || cue === 'bite' ? .72 : .50
  const volume = effectVolume(level)
  if (!volume) return
  const source = sounds[cue]
  let audio = audioBySource.get(source)
  if (!audio) {
    audio = new Audio(source)
    audioBySource.set(source, audio)
  }

  audio.volume = volume
  audio.loop = loop
  audio.currentTime = 0
  void audio.play().catch(() => {})
  return () => audio.pause()
}
