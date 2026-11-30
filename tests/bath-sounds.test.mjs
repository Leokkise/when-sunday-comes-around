import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.endsWith('.mp3')) {
      return { url: 'data:text/javascript,' + encodeURIComponent('export default ' + JSON.stringify(specifier)), shortCircuit: true }
    }
    return next(specifier === './audio-settings' ? './audio-settings.ts' : specifier, context)
  },
})
const { createBathSounds } = await import('../src/bath-sounds.ts')
const clips = []
globalThis.Audio = class {
  paused = true
  constructor(source) { this.source = source; clips.push(this) }
  play() { this.paused = false; return Promise.resolve() }
  pause() { this.paused = true }
}

const sounds = createBathSounds()
assert.equal(clips.length, 0)
sounds.startShower()
sounds.startShower()
sounds.play('water')
assert.equal(clips.length, 1, 'a held shower suppresses one-shot rinsing')
assert.equal(clips[0].loop, true)
sounds.stopShower()
sounds.play('water')
assert.equal(clips.length, 2)
assert.equal(clips[0].paused, true)
sounds.play('soap')
sounds.play('lather')
assert.equal(clips.length, 3, 'rapid lathering shares one recording')
sounds.stop()
assert.ok(clips.every(clip => clip.paused))
