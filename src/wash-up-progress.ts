export function restoreWashPhase(saved: {
  phase?: unknown
  hasBodyWetting?: unknown
  combinedShower?: unknown
  directBandaging?: unknown
}, stepCount: number) {
  if (typeof saved.phase !== 'number' || !Number.isInteger(saved.phase) || saved.phase < 0) return
  const hadSeparateBodyStep = saved.hasBodyWetting === true && saved.combinedShower !== true
  const previousPhase = hadSeparateBodyStep && saved.phase >= 4 ? saved.phase - 1 : saved.phase
  // Older games also had scrape-cleaning steps before bandaging.
  const legacyPhase = saved.directBandaging === true || previousPhase < 8
    ? previousPhase : Math.max(8, previousPhase - 2)
  if (legacyPhase > 9) return
  return Math.min(legacyPhase, stepCount)
}
