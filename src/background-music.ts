import { audioVolume } from './audio-settings'
import tableTheme from '../assets/shared/audio/table-theme.m4a'

const positionKey = 'sunday-background-music-position'
const music = new Audio()
music.preload = 'none'
music.loop = true
music.volume = audioVolume('music') / 100

function playMusic() {
  if (!music.volume || !music.paused) return
  if (!music.getAttribute('src')) {
    music.src = tableTheme
    try { music.currentTime = Number(sessionStorage.getItem(positionKey)) || 0 }
    catch { /* Playback can start from the beginning. */ }
  }
  void music.play().catch(() => { /* Retry on the next interaction. */ })
}

function syncMusic() {
  music.volume = audioVolume('music') / 100
  if (music.volume) playMusic()
  else music.pause()
}

window.addEventListener('sunday-volume-change', syncMusic)

window.addEventListener('click', playMusic)
window.addEventListener('pointerup', event => {
  if (event.pointerType !== 'mouse') playMusic()
})
window.addEventListener('pagehide', () => {
  if (music.getAttribute('src')) {
    try { sessionStorage.setItem(positionKey, String(music.currentTime)) }
    catch { /* Position is optional. */ }
  }
  music.pause()
})
window.addEventListener('pageshow', event => {
  if (!event.persisted) return
  music.volume = audioVolume('music') / 100
  if (music.getAttribute('src')) {
    try { music.currentTime = Number(sessionStorage.getItem(positionKey)) || 0 }
    catch { /* Keep the current position. */ }
  }
  playMusic()
})
playMusic()
