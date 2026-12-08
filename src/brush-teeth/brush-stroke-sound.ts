import { effectVolume } from '../audio-settings'
import recording from '../../assets/brush/audio/bristles-loop.flac'

export function createBrushStrokeSound() {
  let context: AudioContext | undefined
  let gain: GainNode | undefined
  let loop: AudioBufferSourceNode | undefined
  let loading: Promise<void> | undefined
  let silenceTimer: number | undefined
  let active = false
  let rate = 1

  function update() {
    if (!context || !gain || !loop) return
    const now = context.currentTime
    gain.gain.setTargetAtTime(active ? effectVolume(.42) : 0, now, .006)
    loop.playbackRate.setTargetAtTime(rate, now, .035)
  }

  function stop() {
    window.clearTimeout(silenceTimer)
    active = false
    update()
  }

  function prepare() {
    if (!effectVolume(.42) || typeof AudioContext === 'undefined') return
    const audio = context ??= new AudioContext()
    if (audio.state !== 'running') void audio.resume().catch(() => {})
    loading ??= fetch(recording)
      .then(response => {
        if (!response.ok) throw new Error('Could not load the brushing sound')
        return response.arrayBuffer()
      })
      .then(bytes => audio.decodeAudioData(bytes))
      .then(buffer => {
        if (context !== audio) return
        gain = audio.createGain()
        gain.gain.value = 0
        loop = audio.createBufferSource()
        loop.buffer = buffer
        loop.loop = true
        loop.connect(gain).connect(audio.destination)
        loop.start()
        update()
      })
      .catch(() => { if (context === audio) loading = undefined })
  }

  return {
    prepare,
    stroke(pixelsPerMs: number, idleMs = 65) {
      active = true
      rate = Math.max(.8, Math.min(1.25, .77 + pixelsPerMs * .5))
      update()
      window.clearTimeout(silenceTimer)
      silenceTimer = window.setTimeout(stop, idleMs)
    },
    stop,
    dispose() {
      stop()
      if (context) void context.close().catch(() => {})
      context = gain = loop = loading = undefined
    },
  }
}
