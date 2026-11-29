import assert from 'node:assert/strict'
import { biteGoal, feedingInstruction, nextFeedingPhase } from '../src/fried-rice/feeding-state.ts'

let phase = 'rest'
let bites = 0
for (; bites < biteGoal; bites++) {
  if (bites === 0) phase = nextFeedingPhase(phase, 'pick-up')
  assert.equal(phase, 'empty')
  assert.equal(nextFeedingPhase(phase, 'feed'), 'empty', 'an empty spoon cannot feed')
  phase = nextFeedingPhase(phase, 'scoop')
  assert.equal(nextFeedingPhase(phase, 'scoop'), 'scooping', 'repeat activation cannot scoop twice')
  assert.equal(nextFeedingPhase(phase, 'put-back'), 'scooping', 'a scoop cannot be interrupted')
  phase = nextFeedingPhase(phase, 'scooped')
  phase = nextFeedingPhase(phase, 'feed')
  assert.equal(phase, 'feeding')
  assert.equal(nextFeedingPhase(phase, 'feed'), 'feeding', 'repeat activation cannot feed twice')
  phase = nextFeedingPhase(phase, 'arrived')
  assert.equal(phase, 'chewing')
  assert.equal(nextFeedingPhase(phase, 'scoop'), 'chewing', 'wait until chewing finishes')
  phase = nextFeedingPhase(phase, 'swallowed')
}
assert.equal(bites, 5)
assert.equal(nextFeedingPhase('empty', 'put-back'), 'rest')
assert.equal(nextFeedingPhase('loaded', 'put-back'), 'rest')
assert.equal(nextFeedingPhase('rest', 'swallowed'), 'rest', 'a stale finish cannot create a bite')
for (const phase of ['rest', 'empty', 'scooping', 'loaded', 'feeding', 'chewing']) assert.ok(feedingInstruction[phase])
console.log('Five bites, scoop/feed guards, chewing lock and spoon cancellation passed.')
