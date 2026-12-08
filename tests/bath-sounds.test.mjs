import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

registerHooks({
  resolve(specifier, context, next) {
    if (/\.(mp3|flac)$/.test(specifier)) {
      return { url: 'data:text/javascript,' + encodeURIComponent('export default ' + JSON.stringify(specifier)), shortCircuit: true }
    }
    return next(specifier === '../audio-settings' ? '../audio-settings.ts' : specifier, context)
  },
})
const { createBathSounds } = await import('../src/wash-up/bath-sounds.ts')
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
const soap = clips.at(-1)
sounds.play('lather')
const lather = clips.at(-1)
assert.match(lather.source, /shampoo-lather\.flac$/)
assert.ok(lather.volume > soap.volume && !lather.paused)
sounds.play('lather')
assert.equal(clips.length, 4, 'rapid shampoo rubs reuse the same clip')
sounds.play('leaf')
const leaf = clips.at(-1)
assert.match(leaf.source, /dry-leaf\.mp3$/)
assert.ok(leaf.volume > 0 && !leaf.paused)
leaf.currentTime = .05
sounds.play('leaf')
assert.equal(leaf.currentTime, 0, 'rapid leaf removals replay the cue')
sounds.stop()
assert.ok(clips.every(clip => clip.paused))
