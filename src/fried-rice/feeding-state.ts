export const biteGoal = 5
export type FeedingPhase = 'rest' | 'empty' | 'scooping' | 'loaded' | 'feeding' | 'chewing'
export type FeedingAction = 'pick-up' | 'scoop' | 'scooped' | 'feed' | 'arrived' | 'swallowed' | 'put-back'

export function nextFeedingPhase(phase: FeedingPhase, action: FeedingAction): FeedingPhase {
  switch (action) {
    case 'pick-up': return phase === 'rest' ? 'empty' : phase
    case 'scoop': return phase === 'empty' ? 'scooping' : phase
    case 'scooped': return phase === 'scooping' ? 'loaded' : phase
    case 'feed': return phase === 'loaded' ? 'feeding' : phase
    case 'arrived': return phase === 'feeding' ? 'chewing' : phase
    case 'swallowed': return phase === 'chewing' ? 'empty' : phase
    case 'put-back': return phase === 'empty' || phase === 'loaded' ? 'rest' : phase
  }
}

export const feedingInstruction = {
  rest: 'Drag the spoon by its handle, or tap it to pick it up.',
  empty: 'Drag the spoon onto the rice and release, or tap the rice.',
  scooping: 'Picking up some rice…',
  loaded: 'Drag the spoon to his mouth and release, or tap his mouth.',
  feeding: 'Here comes a spoonful!',
  chewing: 'Wait while he chews.',
} satisfies Record<FeedingPhase, string>
