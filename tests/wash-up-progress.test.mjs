import assert from 'node:assert/strict'
import { restoreWashPhase } from '../src/wash-up/wash-up-progress.ts'

const steps = 8
for (let phase = 0; phase <= 7; phase++) {
  assert.equal(restoreWashPhase({ phase, combinedShower: true, directBandaging: true }, steps), phase)
}
for (const phase of [8, 9]) {
  assert.equal(restoreWashPhase({ phase, directBandaging: true }, steps), steps,
    'bandaging and completed saves resume at the finished bath')
}
for (const phase of [8, 9, 10, 11]) {
  assert.equal(restoreWashPhase({ phase }, steps), steps,
    'older scrape-cleaning and bandaging saves also finish the bath')
}
assert.equal(restoreWashPhase({ phase: 8, hasBodyWetting: true }, steps), 7,
  'the old separate wetting step preserves unfinished drying')
assert.equal(restoreWashPhase({ phase: 12, hasBodyWetting: true }, steps), steps)
assert.equal(restoreWashPhase({ phase: 8, combinedShower: true, directBandaging: true }, steps), steps,
  'new finished saves remain finished after reload')
for (const phase of [-1, .5, '7', undefined, 12, Number.NaN]) {
  assert.equal(restoreWashPhase({ phase }, steps), undefined)
}
assert.equal(restoreWashPhase({ phase: 10, directBandaging: true }, steps), undefined)
console.log('Current, legacy, completed, and invalid bath checkpoints passed.')
