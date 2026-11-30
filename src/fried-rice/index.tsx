import { playKitchenSound } from './kitchen-sounds'
import '../background-music'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { ActivityBackLink } from '../activity-back-link'
import { ActivityTitle } from '../activity-title'
import { ActivityEntry } from '../activity-loading'
import { loadImages } from '../image-loading'
import { InkFilters } from '../ink-filters'
import { ui } from '../ui-classes'
import { carrotCuts, CarrotPieces } from './carrot-cuts'
import { spatulaBlade, spatulaGrip, SpatulaSweep } from './spatula-sweep'
import { DicedCarrot, dicedCarrotArt } from './diced-carrot'
import { EggArt } from './egg-art'
import { EggScramble, eggScrambleArt } from './egg-scramble'
import { RiceMix, riceMixArt } from './rice-mix'
import { RicePour, riceBowlLaunch, ricePourArt, ricePourMs } from './rice-pour'
import { SeasoningSprinkle, seasoningLaunch, seasoningMs, type Seasoning } from './seasoning-sprinkle'
import { FeedingScene, feedingArt } from './feeding'
import { feedingInstruction, type FeedingPhase } from './feeding-state'
import { recipe, riceMixStrokeGoal, stepKey, storage, supplies, type CookingAction, type Storage, type Supply } from './recipe'
import kitchenUpper from '../../assets/fried-rice/scene/kitchen-upper.webp'
import lowerCounter from '../../assets/fried-rice/scene/lower-counter.webp'
import table from '../../assets/fried-rice/scene/table.webp'
import cupboardDoor from '../../assets/fried-rice/scene/cupboard-door.webp'
import cupboardInterior from '../../assets/fried-rice/scene/cupboard-inside.webp'
import fridgeBody from '../../assets/fried-rice/scene/fridge-body.webp'
import fridgeDoor from '../../assets/fried-rice/scene/fridge-door.webp'
import fridgeInterior from '../../assets/fried-rice/scene/fridge-inside.webp'
import choppingCarrot from '../../assets/fried-rice/food/whole-carrot.webp'
import friedRice from '../../assets/fried-rice/food/fried-rice.webp'
import notePaper from '../../assets/shared/note-paper.webp'
import electricCooker from '../../assets/fried-rice/tools/electric-cooker.webp'

const areas = Object.keys(storage) as Storage[]
const openingArt = [kitchenUpper, lowerCounter, table, cupboardDoor, fridgeBody, fridgeDoor, notePaper, electricCooker]
const carrotPrepArt = [choppingCarrot, dicedCarrotArt.raw, supplies.plate.image]
const eggPrepArt = eggScrambleArt.sequence
const ricePrepArt = [ricePourArt.bowl, ricePourArt.mound, ...riceMixArt]
const knifeLength = { min: 82, max: 247, cqw: 24.3 }
const bladeTip = 4
const bladeHeel = 50
const bladeAnchor = 39
const handleAnchor = 65
const kitchenStyle = {
  '--fried-rice-wall': `url(${kitchenUpper})`,
  '--fried-rice-counter-art': `url(${lowerCounter})`,
  '--fried-rice-door': `url(${cupboardDoor})`,
  '--fried-rice-door-inside': `url(${cupboardInterior})`,
  '--fried-rice-fridge': `url(${fridgeDoor})`,
  '--fried-rice-fridge-inside': `url(${fridgeInterior})`,
  '--fried-rice-knife-length': `clamp(${knifeLength.min}px,${knifeLength.cqw}cqw,${knifeLength.max}px)`,
  '--fried-rice-knife-handle': `${handleAnchor}%`,
  '--fried-rice-knife-blade-offset': `calc(var(--fried-rice-cut-knife-length,var(--fried-rice-knife-length)) * ${(handleAnchor - bladeHeel) / 100})`,
  '--fried-rice-knife-blade-span': `calc(var(--fried-rice-cut-knife-length,var(--fried-rice-knife-length)) * ${(bladeHeel - bladeTip) / 100})`,
  '--fried-rice-spatula-grip': `${-spatulaGrip.x * 100}% ${-spatulaGrip.y * 100}%`,
} as CSSProperties
const uprightKnifeStyle = {
  ...kitchenStyle,
  '--fried-rice-cut-knife-length': 'calc(var(--fried-rice-knife-length) * 0.9)',
} as CSSProperties
const guideStyle = { '--activity-note-paper': `url(${notePaper})` } as CSSProperties
const panGuide = <svg className={ui('fried-rice-pan-guide')} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  <ellipse cx="50" cy="50" rx="49" ry="49" pathLength="1.875" vectorEffect="non-scaling-stroke" className={ui('fried-rice-pan-guide-dashes')} />
</svg>
const cookingTargets = {
  chop: 'knife', oil: 'oil', carrots: 'carrots', soften: 'spatula', egg: 'eggs',
  scramble: 'spatula', rice: 'rice', mix: 'spatula', salt: 'salt', pepper: 'pepper', serve: 'plate',
} as const satisfies Record<Exclude<CookingAction, 'heat' | 'feed'>, Supply>
const shelfNames = ['Top shelf', 'Middle shelf', 'Bottom shelf'] as const
const shelfName = (row: number, shelfCount: number) => shelfNames[row === shelfCount - 1 ? 2 : row]
const backsplashPatches = Array.from({ length: 15 }, (_, index) => index)
const chopAnimationMs = 330
const carrotSlideMs = 480
const oilPourMs = 1200
const oilWarmMs = 1800
const eggCrackMs = 1050
const serveMs = 1120
const saltStep = recipe.findIndex(step => stepKey(step) === 'get:salt')
const mixRiceStep = recipe.findIndex(step => stepKey(step) === 'cook:mix')
const addCarrotStep = recipe.findIndex(step => stepKey(step) === 'cook:carrots')
const feedStep = recipe.findIndex(step => stepKey(step) === 'cook:feed')
const panAnimationStyle = {
  '--fried-rice-egg-crack-time': `${eggCrackMs}ms`,
  '--fried-rice-rice-time': `${ricePourMs}ms`,
} as CSSProperties
type Pouring = { item: 'oil' } | { item: 'rice' | Seasoning; launch: CSSProperties }
type HeldItem = { item: Supply; x: number; y: number }
type Progress = { stepIndex: number; taps: number; carriedMixTaps?: number }

const progressKey = 'when-sunday-comes-around.fried-rice.v1'

function readProgress(): Progress {
  const fresh = { stepIndex: 0, taps: 0 }
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey) ?? 'null')
    if (saved?.step === 'finished') return { stepIndex: saved.mealEaten ? recipe.length : feedStep, taps: 0 }
    const legacyMix = saved?.seasonBeforeMix !== true && saved?.step === 'cook:mix'
    const legacySeasoning = saved?.seasonBeforeMix !== true &&
      ['get:salt', 'cook:salt', 'get:pepper', 'cook:pepper'].includes(saved?.step)
    // Restore the pickup step for ingredients that used to be saved before adding them.
    const savedStep = legacyMix ? 'get:salt' : saved?.step === 'cook:egg' ? 'get:eggs' : saved?.step === 'cook:rice' ? 'get:rice' :
      saved?.step === 'cook:salt' ? 'get:salt' : saved?.step === 'cook:pepper' ? 'get:pepper' : saved?.step
    const stepIndex = recipe.findIndex(step => stepKey(step) === savedStep)
    if (stepIndex < 0 || saved?.step === 'cook:oil') return fresh
    const step = recipe[stepIndex]
    const savedTaps = Number.isInteger(saved.taps) ? saved.taps : -1
    let completedTaps = savedTaps
    if (savedStep === 'cook:chop' && savedTaps >= 0 && savedTaps < saved.cutTotal) {
      // Saved half-cuts only count once both halves of a line are complete.
      if (saved.cutTotal === 11) {
        completedTaps = Math.max(0, savedTaps - 1)
      } else if (saved.cutTotal === 13) {
        completedTaps = Math.floor(Math.min(savedTaps, 6) / 2) + Math.max(0, savedTaps - 6)
      } else if (saved.cutTotal === 9) {
        completedTaps = savedTaps < 3 ? Math.max(0, savedTaps - 1) : savedTaps + 1
      }
    }
    if ('action' in step && (step.action === 'soften' || step.action === 'scramble') && completedTaps >= step.taps) {
      return { stepIndex: stepIndex + 1, taps: 0 }
    }
    const taps = 'taps' in step && completedTaps >= 0 && completedTaps < step.taps ? completedTaps : 0
    const storedMix = legacySeasoning ? riceMixStrokeGoal : legacyMix ? savedTaps : saved?.carriedMixTaps
    const carriedMixTaps = stepIndex >= saltStep && stepIndex < mixRiceStep && Number.isInteger(storedMix)
      ? Math.max(0, Math.min(riceMixStrokeGoal, storedMix)) : undefined
    return { stepIndex, taps, carriedMixTaps }
  } catch {
    return fresh
  }
}

function saveProgress({ stepIndex, taps, carriedMixTaps }: Progress) {
  try {
    if (stepIndex === 0) localStorage.removeItem(progressKey)
    else {
      const step = stepKey(recipe[stepIndex])
      localStorage.setItem(progressKey, JSON.stringify({
        step, taps, seasonBeforeMix: true, carriedMixTaps, mealEaten: step === 'finished' || undefined,
        cutTotal: step === 'cook:chop' ? carrotCuts.length : undefined,
      }))
    }
  } catch { /* Storage can be unavailable. */ }
}

function FriedRice({ checkpoint, onProgress }: {
  checkpoint: Progress
  onProgress: (progress: Progress) => void
}) {
  const [stepIndex, setStepIndex] = useState(checkpoint.stepIndex)
  const [openStorage, setOpenStorage] = useState<Storage | null>(null)
  const [visitedStorage, setVisitedStorage] = useState<Partial<Record<Storage, true>>>({})
  const [taps, setTaps] = useState(checkpoint.taps)
  const [carriedMixTaps, setCarriedMixTaps] = useState(checkpoint.carriedMixTaps ?? 0)
  const [held, setHeld] = useState<HeldItem | null>(null)
  const [supplyArt, setSupplyArt] = useState<'loading' | 'error' | null>(null)
  const [pouring, setPouring] = useState<Pouring | null>(null)
  const [warmingOil, setWarmingOil] = useState(false)
  const [crackingEgg, setCrackingEgg] = useState(false)
  const [serving, setServing] = useState(false)
  const [feedingPhase, setFeedingPhase] = useState<FeedingPhase>('rest')
  const [stirStarted, setStirStarted] = useState(false)
  const [cutting, setCutting] = useState(false)
  const [knifeGrip, setKnifeGrip] = useState<{ x: number; y: number } | 'guide' | null>(null)
  const knifeReady = knifeGrip !== null
  const cursorKnife = knifeGrip === 'guide' ? null : knifeGrip
  const [mistake, setMistake] = useState<{ item: Supply; attempt: number } | null>(null)
  const page = useRef<HTMLElement>(null)
  const kitchen = useRef<HTMLElement>(null)
  const heldArt = useRef<HTMLElement>(null)
  const restingSpatula = useRef<HTMLImageElement>(null)
  const spatulaPanTarget = useRef<HTMLButtonElement>(null)
  const panVessel = useRef<HTMLDivElement>(null)
  const panRice = useRef<HTMLImageElement>(null)
  const plateRice = useRef<HTMLImageElement>(null)
  const chopTimer = useRef<number | undefined>(undefined)
  const pourTimer = useRef<number | undefined>(undefined)
  const stopHeatingSound = useRef<(() => void) | undefined>(undefined)
  const warmTimer = useRef<number | undefined>(undefined)
  const eggTimer = useRef<number | undefined>(undefined)
  const serveTimer = useRef<number | undefined>(undefined)
  const mealRequest = useRef(false)
  const runVersion = useRef(0)
  useEffect(() => () => {
    runVersion.current += 1
    window.clearTimeout(chopTimer.current)
    window.clearTimeout(pourTimer.current)
    window.clearTimeout(warmTimer.current)
    stopHeatingSound.current?.()
    stopHeatingSound.current = undefined
    window.clearTimeout(eggTimer.current)
    window.clearTimeout(serveTimer.current)
  }, [])
  useLayoutEffect(() => {
    const plated = plateRice.current
    if (!serving || !plated || !panRice.current) return
    const source = panRice.current.getBoundingClientRect()
    const destination = plated.getBoundingClientRect()
    if (!destination.width || !destination.height) return
    plated.style.setProperty('--fried-rice-serve-x', `${source.x + source.width / 2 - destination.x - destination.width / 2}px`)
    plated.style.setProperty('--fried-rice-serve-y', `${source.y + source.height / 2 - destination.y - destination.height / 2}px`)
    plated.style.setProperty('--fried-rice-serve-scale-x', String(source.width / destination.width))
    plated.style.setProperty('--fried-rice-serve-scale-y', String(source.height / destination.height))
    plated.dataset.transferReady = 'true'
  }, [serving])
  const step = recipe[stepIndex]
  const gathering = step && 'item' in step ? step : null
  const cooking = step && 'action' in step ? step : null
  const complete = !step
  const eating = stepIndex >= feedStep
  const frying = addCarrotStep >= 0 && stepIndex > addCarrotStep && stepIndex < feedStep && !serving
  useEffect(() => {
    if (!frying) return
    let stop: (() => void) | undefined
    const pause = () => { stop?.(); stop = undefined }
    const start = () => {
      if (!document.hidden && !stop) stop = playKitchenSound('heat', true)
    }
    const visibility = () => { if (document.hidden) pause(); else start() }
    const resumeOnGesture = () => { pause(); start() }
    start()
    window.addEventListener('pagehide', pause)
    window.addEventListener('pageshow', start)
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('click', resumeOnGesture, { once: true })
    return () => {
      pause()
      window.removeEventListener('pagehide', pause)
      window.removeEventListener('pageshow', start)
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('click', resumeOnGesture)
    }
  }, [frying])
  const mealServed = stepIndex >= feedStep
  const holdingSpatula = held?.item === 'spatula'
  const holdingEgg = held?.item === 'eggs'
  const holdingRice = held?.item === 'rice'
  const pouringOil = pouring?.item === 'oil'
  const pouringRice = pouring?.item === 'rice'
  const seasoning = cooking?.action === 'salt' || cooking?.action === 'pepper' ? cooking.action : null
  const sprinkling = pouring?.item === 'salt' || pouring?.item === 'pepper' ? pouring.item : null
  const scramblingEgg = cooking?.action === 'scramble'
  const mixingRice = cooking?.action === 'mix'
  const grabRestingSpatula = scramblingEgg || mixingRice
  const sweepingCarrot = cooking?.action === 'soften'
  const sweepingEgg = scramblingEgg && stirStarted
  const sweepingRice = mixingRice && stirStarted
  const sweepingSpatula = sweepingCarrot || sweepingEgg || sweepingRice
  const target = cooking && cooking.action !== 'heat' && cooking.action !== 'feed' ? cookingTargets[cooking.action] : null
  const tapGoal = cooking && 'taps' in cooking ? cooking.taps : 1
  const slidingCarrot = cooking?.action === 'chop' && taps === carrotCuts.length
  const cut = carrotCuts[Math.min(taps, carrotCuts.length - 1)]
  const along = cut.axis === 'along'
  const cutLength = cut.to - cut.from
  const cutStart = along ? { x: cut.from, y: cut.position + cut.offset } : { x: cut.position, y: cut.from }
  const cutEnd = along ? { x: cut.to, y: cutStart.y } : { x: cut.position, y: cut.to }
  let instruction = ''
  if (serving) {
    instruction = 'The rice is sliding onto the plate…'
  } else if (pouringOil) {
    instruction = 'The oil is going into the pan.'
  } else if (pouringRice) {
    instruction = 'The rice is going into the pan.'
  } else if (sprinkling) {
    instruction = `Sprinkling ${sprinkling} over the rice…`
  } else if (warmingOil) {
    instruction = 'Wait for the oil to get warm.'
  } else if (crackingEgg) {
    instruction = 'The egg drops into the pan.'
  } else if (sweepingSpatula) {
    instruction = 'Move the spatula left and right. Keep going!'
  } else if (held) {
    instruction = held.item === 'oil' ? 'Tap the pan to add the oil.' :
      holdingRice ? 'Tap the pan to add the rice.' :
      holdingEgg ? 'Tap the pan to crack the egg into it.' :
      seasoning ? `Tap the pan to add ${seasoning}.` :
      holdingSpatula ? 'Tap the pan to start stirring.' :
      cooking?.action === 'carrots' ? 'Tap the pan to add the carrot.' :
      held.item === 'pan' ? 'Tap the pan’s shadow to put it on the cooker.' :
      `Tap the ${supplies[held.item].label.toLowerCase()}’s shadow to put it down.`
  } else if (gathering) {
    const { label, shelves } = storage[gathering.area]
    const row = shelves.findIndex(items => items.some(item => item === gathering.item))
    const shelf = shelfName(row, shelves.length).toLowerCase()
    instruction = openStorage === gathering.area
      ? `Pick up the ${supplies[gathering.item].label.toLowerCase()} from the ${shelf}.`
      : `Open the ${label.toLowerCase()}. Look on the ${shelf}.`
  } else if (cooking && 'instruction' in cooking) {
    instruction = cooking.instruction
  } else if (target) {
    instruction = `Tap the ${supplies[target].label.toLowerCase()} ${tapGoal} times.`
  }
  if (slidingCarrot) {
    instruction = 'The carrot pieces are ready to cook.'
  } else if (knifeReady) {
    instruction = cursorKnife ? 'Move the knife to the line. Click to cut.' : 'Tap near the line to cut.'
  }
  const completedSteps = recipe.slice(0, stepIndex)
  const gathered = (item: Supply) => completedSteps.some(previous => 'item' in previous && previous.item === item)
  const finished = (action: CookingAction) => (action === 'mix' && carriedMixTaps === riceMixStrokeGoal)
    || completedSteps.some(previous => 'action' in previous && previous.action === action)
  function focusNext() {
    requestAnimationFrame(() => page.current?.querySelector<HTMLButtonElement>('[data-next=true]')?.focus())
  }

  function goToStep(next: number) {
    const enteringMix = next === mixRiceStep
    const mixAlreadyDone = enteringMix && carriedMixTaps === riceMixStrokeGoal
    const index = mixAlreadyDone ? next + 1 : next
    const nextTaps = enteringMix && !mixAlreadyDone ? carriedMixTaps : 0
    onProgress({ stepIndex: index, taps: nextTaps, carriedMixTaps: enteringMix ? undefined : carriedMixTaps || undefined })
    if (enteringMix) setCarriedMixTaps(0)
    setStepIndex(index)
    setTaps(nextTaps)
    setMistake(null)
  }

  function advance() {
    goToStep(stepIndex + 1)
  }

  async function serveRice(serveStep: number, keyboard: boolean) {
    if (serveTimer.current !== undefined || mealRequest.current) return
    playKitchenSound('scoop')
    const version = runVersion.current
    mealRequest.current = true
    setSupplyArt('loading')
    try {
      await loadImages(feedingArt)
      if (version !== runVersion.current) return
      setSupplyArt(null)
    } catch {
      if (version === runVersion.current) {
        setSupplyArt('error')
        if (keyboard) focusNext()
      }
      return
    } finally {
      if (version === runVersion.current) mealRequest.current = false
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      goToStep(serveStep + 1)
      if (keyboard) focusNext()
      return
    }
    if (serveStep !== stepIndex) goToStep(serveStep)
    setServing(true)
    serveTimer.current = window.setTimeout(() => {
      serveTimer.current = undefined
      setServing(false)
      goToStep(serveStep + 1)
      if (keyboard) focusNext()
    }, serveMs)
  }

  function kitchenPosition(clientX: number, clientY: number, item?: Supply) {
    const bounds = kitchen.current!.getBoundingClientRect()
    const x = (clientX - bounds.left) / bounds.width * 100
    const y = (clientY - bounds.top) / bounds.height * 100
    if (item === 'knife' || item === 'spatula') return { x, y }
    return {
      x: Math.max(8, Math.min(92, x)),
      y: Math.max(12, Math.min(100, y)),
    }
  }

  function moveHeld(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === 'touch' || !heldArt.current) return
    const { x, y } = kitchenPosition(event.clientX, event.clientY, cursorKnife ? 'knife' : held?.item)
    heldArt.current.style.setProperty('--fried-rice-held-x', `${x}%`)
    heldArt.current.style.setProperty('--fried-rice-held-y', `${y}%`)
  }

  async function pickUp(item: Supply, event: MouseEvent<HTMLButtonElement>) {
    if (held || supplyArt === 'loading') return
    if (item !== gathering?.item) {
      setMistake(previous => ({ item, attempt: (previous?.attempt ?? 0) + 1 }))
      return
    }
    const keyboard = event.detail === 0
    const bounds = event.currentTarget.getBoundingClientRect()
    const position = keyboard
      ? kitchenPosition(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2, item)
      : kitchenPosition(event.clientX, event.clientY, item)
    const version = runVersion.current
    const pickupArt = item === 'carrots' ? carrotPrepArt : item === 'spatula' ? [dicedCarrotArt.softened] :
      item === 'eggs' ? eggPrepArt : item === 'rice' ? ricePrepArt : null
    if (pickupArt) {
      setSupplyArt('loading')
      try {
        await loadImages(pickupArt)
        if (version !== runVersion.current) return
        setSupplyArt(null)
      } catch {
        if (version !== runVersion.current) return
        setSupplyArt('error')
        if (keyboard) focusNext()
        return
      }
    }
    setHeld({ item, ...position })
    playKitchenSound('pickup')
    setMistake(null)
    if (item === 'spatula') setOpenStorage(null)
    if (item === 'oil' || item === 'eggs' || item === 'rice' || item === 'salt' || item === 'pepper') {
      setOpenStorage(null)
      // Save once the held ingredient goes into the pan.
      setStepIndex(stepIndex + 1)
    }
    if (keyboard) focusNext()
  }

  function place(keyboard: boolean) {
    if (!gathering || held?.item !== gathering.item) return
    playKitchenSound('place')
    const next = recipe[stepIndex + 1]
    if (!next || !('area' in next) || next.area !== gathering.area) setOpenStorage(null)
    setHeld(null)
    if (held.item === 'plate' && next && 'action' in next && next.action === 'serve') {
      goToStep(stepIndex + 1)
      void serveRice(stepIndex + 1, keyboard)
      return
    }
    advance()
    if (keyboard) focusNext()
  }

  function placeSpatula(keyboard: boolean) {
    if (!grabRestingSpatula) return place(keyboard)
    playKitchenSound('place')
    setHeld(null)
    setStirStarted(true)
    if (keyboard) focusNext()
  }

  function tapWithSpatula(event: MouseEvent<HTMLElement>) {
    if (event.detail === 0 || (event.target instanceof Element && event.target.closest('button'))) return
    const pan = spatulaPanTarget.current?.getBoundingClientRect()
    const tool = heldArt.current?.getBoundingClientRect()
    if (!pan || !tool) return

    const bladeX = event.clientX + (spatulaBlade.x - spatulaGrip.x) * tool.width
    const bladeY = event.clientY + (spatulaBlade.y - spatulaGrip.y) * tool.height
    const x = (bladeX - (pan.left + pan.width / 2)) / (pan.width / 2 + tool.width * 0.1)
    const y = (bladeY - (pan.top + pan.height / 2)) / (pan.height / 2 + tool.height * 0.1)
    if (x * x + y * y <= 1) placeSpatula(false)
  }

  function placement(item: Supply, position: string) {
    if (held?.item !== item) return null
    return <button type="button" className={ui(`${position} fried-rice-placement`)} data-next="true"
      aria-label={`Place the ${supplies[item].label.toLowerCase()}`}
      onClick={event => void place(event.detail === 0)}>
      <img draggable={false} src={supplies[item].image} alt="" className={ui('fried-rice-placement-shadow')} />
    </button>
  }

  function cook(keyboard: boolean) {
    if (cooking?.action === 'soften' || cooking?.action === 'scramble' || cooking?.action === 'mix') playKitchenSound('stir')
    if (cooking?.action === 'carrots') playKitchenSound('place')
    if (cooking?.action === 'feed' && taps + 1 === tapGoal) playKitchenSound('place')
    if (taps + 1 < tapGoal) {
      onProgress({ stepIndex, taps: taps + 1 })
      setTaps(taps + 1)
      return
    }
    if (cooking?.action === 'chop') setKnifeGrip(null)
    if (grabRestingSpatula) setStirStarted(false)
    advance()
    if (keyboard) focusNext()
  }

  function pour(item: Pouring['item'], keyboard: boolean) {
    if (cooking?.action !== item || held?.item !== item || pourTimer.current !== undefined) return
    playKitchenSound(item === 'oil' ? 'pour' : item === 'rice' ? 'scoop' : item)
    setHeld(null)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return cook(keyboard)
    const from = heldArt.current?.getBoundingClientRect()
    const pan = panVessel.current?.getBoundingClientRect()
    setPouring(item === 'oil' ? { item } : { item, launch: item === 'rice' ? riceBowlLaunch(from, pan) : seasoningLaunch(from, pan) })
    pourTimer.current = window.setTimeout(() => {
      pourTimer.current = undefined
      setPouring(null)
      cook(keyboard)
    }, item === 'oil' ? oilPourMs : item === 'rice' ? ricePourMs : seasoningMs)
  }

  function warmOil(keyboard: boolean) {
    if (warmTimer.current !== undefined) return
    stopHeatingSound.current = playKitchenSound('heat')
    setWarmingOil(true)
    warmTimer.current = window.setTimeout(() => {
      warmTimer.current = undefined
      stopHeatingSound.current?.()
      stopHeatingSound.current = undefined
      setWarmingOil(false)
      cook(keyboard)
    }, oilWarmMs)
  }

  function crackEgg(keyboard: boolean) {
    if (cooking?.action !== 'egg' || !holdingEgg || eggTimer.current !== undefined) return
    playKitchenSound('crack')
    setHeld(null)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return cook(keyboard)
    setCrackingEgg(true)
    eggTimer.current = window.setTimeout(() => {
      eggTimer.current = undefined
      setCrackingEgg(false)
      cook(keyboard)
    }, eggCrackMs)
  }

  function aimWithKeys(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== (along ? 'ArrowRight' : 'ArrowDown')) return
    event.preventDefault()
    if (!event.repeat) chop(true)
  }

  function chop(keyboard: boolean) {
    if (!knifeReady || chopTimer.current !== undefined) return
    playKitchenSound('chop')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return cook(keyboard)
    setCutting(true)
    chopTimer.current = window.setTimeout(() => {
      setCutting(false)
      if (taps + 1 === tapGoal) {
        setTaps(tapGoal)
        chopTimer.current = window.setTimeout(() => {
          chopTimer.current = undefined
          cook(keyboard)
        }, carrotSlideMs)
        return
      }
      chopTimer.current = undefined
      cook(keyboard)
    }, chopAnimationMs)
  }

  function reset() {
    onProgress({ stepIndex: 0, taps: 0 })
    runVersion.current += 1
    window.clearTimeout(chopTimer.current)
    window.clearTimeout(pourTimer.current)
    window.clearTimeout(warmTimer.current)
    stopHeatingSound.current?.()
    stopHeatingSound.current = undefined
    window.clearTimeout(eggTimer.current)
    window.clearTimeout(serveTimer.current)
    chopTimer.current = undefined
    pourTimer.current = undefined
    warmTimer.current = undefined
    eggTimer.current = undefined
    serveTimer.current = undefined
    mealRequest.current = false
    setStepIndex(0)
    setOpenStorage(null)
    setVisitedStorage({})
    setHeld(null)
    setTaps(0)
    setCarriedMixTaps(0)
    setMistake(null)
    setSupplyArt(null)
    setPouring(null)
    setWarmingOil(false)
    setCrackingEgg(false)
    setServing(false)
    setFeedingPhase('rest')
    setStirStarted(false)
    setCutting(false)
    setKnifeGrip(null)
  }

  const preparingCarrot = !finished('chop')
  const carrotSetAside = slidingCarrot || !preparingCarrot
  const cookerOnTable = gathered('pan') || held?.item === 'pan'
  const platesLeft = 3 - (carrotSetAside ? 1 : 0) - (gathered('plate') || held?.item === 'plate' ? 1 : 0)
  const plateOnCounter = held?.item === 'plate' || gathered('plate')
  const clearingSpatula = gathering?.item === 'plate' || plateOnCounter
  const canAddCarrot = cooking?.action === 'carrots'
  const holdingDicedCarrot = canAddCarrot && held?.item === 'carrots'
  const platePlaced = plateOnCounter && held?.item !== 'plate'
  const counterItem = platePlaced || preparingCarrot || canAddCarrot || sweepingCarrot || grabRestingSpatula || holdingSpatula || held?.item === 'pan' || cooking?.action === 'oil' || cooking?.action === 'egg' || cooking?.action === 'rice' || seasoning ? null : held?.item ?? target
  const keepSpatula = gathered('spatula') && !gathered('plate')
  const heldPosition = cursorKnife ?? held
  const heldStyle = heldPosition ? { '--fried-rice-held-x': `${heldPosition.x}%`, '--fried-rice-held-y': `${heldPosition.y}%` } as CSSProperties : undefined
  const previous = completedSteps.at(-1)
  const previousAction = previous && 'action' in previous ? previous.action : null

  function itemOnShelf(item: Supply) {
    if (item === 'plate') return platesLeft > 0
    if (item === 'eggs' && gathered(item)) return true
    if (held?.item === item || pouring?.item === item) return false
    return !gathered(item) || ((item === 'oil' || item === 'salt' || item === 'pepper') && finished(item))
  }

  function counterSupply(item: Supply) {
    if (held?.item === item) return placement(item, 'fried-rice-work-item')
    const label = supplies[item].label
    const art = <img draggable={false} src={supplies[item].image} alt="" className={ui('size-full object-contain fried-rice-item-highlight')} />
    return target === item && !serving
      ? <button type="button" className={ui('fried-rice-work-item fried-rice-target group/item')} data-next="true"
        aria-label={step.title} onClick={event => cook(event.detail === 0)}>
        <span className="grid size-full min-h-0 grid-rows-[minmax(0,1fr)] place-items-center">{art}</span>
        <span aria-hidden="true" className={ui('fried-rice-item-label')}>{label}</span>
      </button>
      : <span className={ui('fried-rice-work-item group/item')} role="img" aria-label={label}>
        {art}
        <span aria-hidden="true" className={ui('fried-rice-item-label')}>{label}</span>
      </span>
  }

  return <main className={ui('activity-type pantry-page activity-title-layout fried-rice-compact-phone max-[760px]:grid-cols-1')} ref={page} onKeyDown={event => {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault()
    if (event.key !== 'Escape' || chopTimer.current !== undefined || pourTimer.current !== undefined || (!held && !knifeReady) || supplyArt === 'loading') return
    event.preventDefault()
    setKnifeGrip(null)
    if (held?.item === 'oil' || holdingEgg || holdingRice || seasoning) setStepIndex(stepIndex - 1)
    setHeld(null)
    setSupplyArt(null)
    focusNext()
  }}>
    <InkFilters />
    <ActivityBackLink />
    <ActivityTitle className="activity-top-title max-[760px]:[--activity-title-side-space:164px]">Fried Rice with Egg and Carrot</ActivityTitle>
    <div className={ui('pantry-layout pantry-landscape-layout pantry-portrait-layout fried-rice-portrait-layout fried-rice-laptop-layout')}>
      <div className={ui('pantry-frame')}>
        <section ref={kitchen} aria-label="Kitchen" className={ui('fried-rice-stage')}
          style={knifeReady && !along ? uprightKnifeStyle : kitchenStyle}
          data-grabbing-tool={knifeReady || sweepingSpatula || !!held || undefined}
          onClick={holdingSpatula ? tapWithSpatula : undefined}
          onPointerMove={held || cursorKnife ? moveHeld : undefined}>
          <div className={ui('fried-rice-rear')} inert={eating}>
            <img draggable={false} src={kitchenUpper} className={ui('fried-rice-room-upper')} alt="" />
            <img draggable={false} src={lowerCounter} className={ui('fried-rice-room-counter')} alt="" />
            {!cookerOnTable && <img draggable={false} src={electricCooker} className={ui('fried-rice-parked-cooker')}
              alt="Portable electric cooker on the rear counter" />}
            <div className={ui('fried-rice-backsplash-extension')} aria-hidden="true">
              {backsplashPatches.map(patch => <span key={patch} className={ui('fried-rice-backsplash-tiles')} />)}
            </div>
            {areas.map(area => {
              const { label, shelves } = storage[area]
              const isOpen = openStorage === area
              const isNext = !held && gathering?.area === area
              return <div key={area} data-storage={area} className={ui('fried-rice-storage group/storage')} data-open={isOpen || undefined}>
                {area === 'fridge' && <img draggable={false} src={fridgeBody} alt="" className={ui('fried-rice-fridge-body')} />}
                <button type="button" className={ui('fried-rice-door peer/door')} aria-expanded={isOpen}
                  aria-label={isOpen ? `Close ${label.toLowerCase()}` : label}
                  aria-controls={`fried-rice-${area}-shelves`}
                  data-next={isNext && !isOpen || undefined}
                  onClick={event => {
                    setMistake(null)
                    if (!isOpen && !visitedStorage[area]) setVisitedStorage(current => ({ ...current, [area]: true }))
                    setOpenStorage(isOpen ? null : area)
                    if (area !== 'fridge') playKitchenSound(isOpen ? 'cabinetClose' : 'cabinetOpen')
                    if (event.detail === 0 && !isOpen && isNext) focusNext()
                  }} />
                <span aria-hidden="true" className={ui('fried-rice-door-swing')}>
                  <span className={ui('fried-rice-door-face fried-rice-door-front')} />
                  {visitedStorage[area] && <span className={ui('fried-rice-door-face fried-rice-door-inside')} />}
                </span>
                <div id={`fried-rice-${area}-shelves`} role="group" aria-label={`Inside ${label.toLowerCase()}`} inert={!isOpen} aria-hidden={!isOpen}
                  className={ui('fried-rice-shelf')}>
                  {visitedStorage[area] && shelves.map((items, row) => <div key={row} role="group"
                    aria-label={shelfName(row, shelves.length)} data-count={items.length}
                    className={ui(area === 'fridge' && row === shelves.length - 1 ? 'fried-rice-shelf-row fried-rice-fridge-floor' : 'fried-rice-shelf-row')}>
                    {items.map(item => <div key={item} className="relative min-h-0 min-w-0">
                      {itemOnShelf(item) && <button type="button" className={ui('fried-rice-supply group/item')} aria-label={supplies[item].label}
                        data-item={item} data-next={isOpen && isNext && gathering?.item === item || undefined}
                        onClick={event => void pickUp(item, event)} disabled={!!held || supplyArt === 'loading'}>
                        {item === 'eggs' && gathered(item)
                          ? <EggArt variant="shelf-pair" className={ui('fried-rice-shelf-eggs fried-rice-item-highlight')} />
                          : Array.from({ length: item === 'plate' ? platesLeft : 1 }, (_, layer) => <img draggable={false} key={layer}
                            src={supplies[item].image} alt="" className={ui('fried-rice-supply-art fried-rice-item-highlight')}
                            style={item === 'plate' ? { '--fried-rice-plate-offset': `${(platesLeft - 1 - layer) * 9}%` } as CSSProperties : undefined} />)}
                        <span aria-hidden="true" className={ui('fried-rice-item-label')}>{supplies[item].label}</span>
                        {mistake?.item === item && <b key={mistake.attempt} className={ui('activity-tool-x fried-rice-wrong')} aria-hidden="true">×</b>}
                      </button>}
                    </div>)}
                  </div>)}
                </div>
              </div>
            })}
          </div>
          <img draggable={false} src={table} className={ui('fried-rice-table-art')} alt="" />
          <div className={ui('fried-rice-worktop')} hidden={eating} data-served={plateOnCounter || undefined} aria-label="Cooking counter">
            {(!finished('carrots') || previousAction === 'carrots') && <div className={ui('fried-rice-prep')} data-set-aside={carrotSetAside || undefined}
              style={{ '--fried-rice-slide-time': `${carrotSlideMs}ms` } as CSSProperties}>
              {preparingCarrot && (gathered('board') ? <span className={ui('fried-rice-prep-board fried-rice-board-contact group/item')}>
                <img draggable={false} src={supplies.board.image} alt="Cutting board" className="relative size-full object-contain" />
                <span aria-hidden="true" className={ui('fried-rice-item-label')}>Cutting board</span>
              </span> : placement('board', 'fried-rice-prep-board'))}
              {gathered('carrots') ? <div className={ui('fried-rice-chop-scene')} data-cutting={cutting || undefined}
                data-along={along || undefined} style={{
                '--fried-rice-chop-art': `url(${choppingCarrot})`,
                '--fried-rice-cut-start-x': `${cutStart.x}%`,
                '--fried-rice-cut-start-y': `${cutStart.y}%`,
                '--fried-rice-cut-end-x': `${cutEnd.x}%`,
                '--fried-rice-cut-end-y': `${cutEnd.y}%`,
                '--fried-rice-cut-length': `${cutLength}%`,
                '--fried-rice-cut-time': `${chopAnimationMs}ms`,
                '--fried-rice-knife-anchor': `${bladeAnchor}%`,
              } as CSSProperties}>
                {carrotSetAside && <div className={ui('fried-rice-carrot-dish fried-rice-carrot-set-aside group/dish')}>
                  <img draggable={false} src={supplies.plate.image} className={ui('fried-rice-carrot-plate')} alt="Carrot plate" />
                  {canAddCarrot && <button type="button" className={ui('fried-rice-add-carrot')}
                    data-next={!holdingDicedCarrot || undefined} aria-label={holdingDicedCarrot ? 'Put the carrot back' : 'Pick up the chopped carrot'}
                    onClick={event => {
                      const keyboard = event.detail === 0
                      const bounds = event.currentTarget.getBoundingClientRect()
                      playKitchenSound(holdingDicedCarrot ? 'place' : 'pickup')
                      setHeld(holdingDicedCarrot ? null : {
                        item: 'carrots',
                        ...kitchenPosition(keyboard ? bounds.left + bounds.width / 2 : event.clientX,
                          keyboard ? bounds.top + bounds.height / 2 : event.clientY),
                      })
                      if (keyboard) focusNext()
                    }} />}
                </div>}
                {!holdingDicedCarrot && previousAction !== 'carrots' && <div className={ui('absolute inset-0 fried-rice-carrot-set-aside')}>
                  <div className={ui('fried-rice-chop-carrot')} role={canAddCarrot ? undefined : 'img'}
                    aria-label={canAddCarrot ? undefined : carrotSetAside ? 'Diced carrot on a plate' : taps ? 'Partly cut carrot' : 'Carrot on the cutting board'}>
                    {carrotSetAside ? <DicedCarrot className="fried-rice-diced-carrot" /> : <>
                      <span className={ui('fried-rice-carrot-frame')} data-frame={cutting ? 'before' : undefined}>
                        <CarrotPieces taps={taps} cutting={cutting} />
                      </span>
                      {cutting && <span className={ui('fried-rice-carrot-frame')} data-frame="after">
                        <CarrotPieces taps={taps + 1} splitting={along} />
                      </span>}
                    </>}
                  </div>
                </div>}
                {knifeReady && (!cursorKnife || cutting) && <img draggable={false} src={supplies.knife.image} className={ui('fried-rice-chop-knife')} alt="" />}
                {knifeReady && !slidingCarrot && <button type="button" className={ui('fried-rice-chop-target')} data-next="true"
                  data-blade-aim={!!cursorKnife || undefined}
                  aria-label="Cut the carrot" aria-description={`Cut ${taps + 1} of ${tapGoal}.`}
                  aria-keyshortcuts={along ? 'Enter Space ArrowRight' : 'Enter Space ArrowDown'} aria-disabled={cutting || undefined}
                  onKeyDown={aimWithKeys} onClick={event => chop(event.detail === 0)} />}
                {!carrotSetAside && <span className={ui('fried-rice-cut-guide')} aria-hidden="true" />}
              </div> : placement('carrots', 'fried-rice-prep-carrot')}
              {cooking?.action === 'chop' && !knifeReady ? <button type="button"
                className={ui('fried-rice-prep-knife fried-rice-knife-pickup group/item')} data-next="true" aria-label="Pick up the knife"
                onClick={event => {
                  const touch = 'pointerType' in event.nativeEvent && event.nativeEvent.pointerType === 'touch'
                  playKitchenSound('pickup')
                  setKnifeGrip(event.detail === 0 || touch ? 'guide' : kitchenPosition(event.clientX, event.clientY, 'knife'))
                  if (event.detail === 0) focusNext()
                }}>
                <img draggable={false} src={supplies.knife.image} alt="" />
                <span aria-hidden="true" className={ui('fried-rice-item-label')}>Knife</span>
              </button> : preparingCarrot && !knifeReady && (gathered('knife') ? <span className={ui('fried-rice-prep-knife group/item')}>
                <img draggable={false} src={supplies.knife.image} alt="Knife" />
                <span aria-hidden="true" className={ui('fried-rice-item-label')}>Knife</span>
              </span> : placement('knife', 'fried-rice-prep-knife'))}
            </div>}
            {!preparingCarrot && <div className={ui('fried-rice-pan')}
              data-plating={plateOnCounter || undefined} data-retiring={complete || undefined} aria-hidden={complete || undefined}>
              {cookerOnTable && <img draggable={false} src={electricCooker}
                className={ui('fried-rice-cooker')} alt="Portable electric cooker" />}
              {cookerOnTable && <span className={ui('fried-rice-cooker-light')}
                data-on={!complete && (warmingOil || finished('heat')) || undefined} aria-hidden="true" />}
              {cooking?.action === 'heat' && <button type="button" className={ui('fried-rice-cooker-dial')}
                data-next="true" aria-label="Turn on the cooker" aria-disabled={warmingOil || undefined}
                aria-busy={warmingOil || undefined} onClick={event => warmOil(event.detail === 0)}>
                {!warmingOil && <span aria-hidden="true" className={ui('fried-rice-dial-guide')}>
                  <span className={ui('fried-rice-dial-orbit')} />
                </span>}
              </button>}
              <div ref={panVessel} className={ui('fried-rice-pan-vessel group/item')}
                data-serving={serving || undefined} style={panAnimationStyle}>
              {gathered('pan') ? <>
                <img draggable={false} src={supplies.pan.image} className={ui('size-full object-contain fried-rice-item-highlight')} alt="Frying pan" />
                {cooking?.action !== 'heat' && !sweepingSpatula && !holdingSpatula && !holdingEgg && !crackingEgg && !holdingRice && !pouringRice && !seasoning && <span aria-hidden="true" className={ui('fried-rice-item-label')}>Frying pan</span>}
              </> : placement('pan', 'absolute inset-0')}
              {(finished('oil') || pouringOil) && <span className={ui('fried-rice-oil')}
                data-pouring={pouringOil || undefined}
                data-oil-stage={finished('rice') ? 'rice' : finished('egg') ? 'egg' : finished('carrots') ? 'carrot' : undefined}
                aria-hidden="true" style={{ '--fried-rice-pour-time': `${oilPourMs}ms` } as CSSProperties} />}
              {cooking?.action === 'oil' && <button type="button" className={ui('fried-rice-pan-target')}
                data-next="true" aria-label="Pour oil into the pan" aria-disabled={pouringOil || undefined}
                aria-busy={pouringOil || undefined} onClick={event => pour('oil', event.detail === 0)}>{panGuide}</button>}
              {cooking?.action === 'rice' && <button type="button" className={ui('fried-rice-pan-target aria-busy:focus-visible:outline-none')}
                data-next="true" aria-label="Pour rice into the pan" aria-disabled={pouringRice || undefined}
                aria-busy={pouringRice || undefined} onClick={event => pour('rice', event.detail === 0)}>{panGuide}</button>}
              {seasoning && <button type="button" className={ui('fried-rice-pan-target aria-busy:focus-visible:outline-none')}
                data-next="true" aria-label={`Sprinkle ${seasoning} over the rice`} aria-disabled={!!sprinkling || undefined}
                aria-busy={!!sprinkling || undefined} onClick={event => pour(seasoning, event.detail === 0)}>{panGuide}</button>}
              {holdingDicedCarrot && <button type="button" className={ui('fried-rice-pan-target')}
                data-next="true" aria-label="Add the carrot to the pan" onClick={event => {
                  setHeld(null)
                  cook(event.detail === 0)
                }}>{panGuide}</button>}
              {holdingSpatula && <button ref={spatulaPanTarget} type="button" className={ui('fried-rice-pan-target')}
                data-next="true" aria-label="Put the spatula in the pan" onClick={event => placeSpatula(event.detail === 0)}>{panGuide}</button>}
              {cooking?.action === 'egg' && <button type="button" className={ui('fried-rice-pan-target aria-busy:focus-visible:outline-none')}
                data-next="true" aria-label="Crack the egg into the pan" aria-disabled={crackingEgg || undefined}
                aria-busy={crackingEgg || undefined} onClick={event => crackEgg(event.detail === 0)}>{panGuide}</button>}
              {pouringOil && <span className={ui('fried-rice-pouring')} aria-hidden="true"
                style={{ '--fried-rice-pour-time': `${oilPourMs}ms` } as CSSProperties}>
                <img draggable={false} src={supplies.oil.image} className={ui('fried-rice-pour-bottle')} alt="" />
                <span className={ui('fried-rice-oil-stream')} />
              </span>}
              {sweepingSpatula ? <SpatulaSweep spatula={supplies.spatula.image} restingSpatula={restingSpatula}
                count={taps} goal={tapGoal} onSweep={cook} doneLabel={sweepingRice ? 'Fried rice mixed.' : sweepingEgg ? 'Egg and carrot mixed.' : 'Carrot softened.'}
                previewDuringDrag={sweepingEgg || sweepingRice}
                blendResponse={sweepingEgg || sweepingRice ? 115 : undefined}
                renderFood={(offset, progress) => sweepingRice ? <RiceMix progress={progress} offset={offset} /> :
                  sweepingEgg ? <EggScramble progress={progress} offset={offset} stirring /> :
                  <DicedCarrot className="fried-rice-pan-carrot" label="Carrot in the pan" stirring
                    doneness={progress} stirOffset={offset} />} /> :
                finished('mix') ? !complete && <img draggable={false} ref={panRice} src={friedRice}
                  className={ui('fried-rice-pan-rice fried-rice-rice-finish')} data-plating={serving || undefined} alt="Fried rice" /> :
                pouringRice || finished('rice') ? <RiceMix progress={(mixingRice ? taps : carriedMixTaps) / riceMixStrokeGoal} arriving={pouringRice} /> :
                finished('egg') ? <EggScramble progress={finished('scramble') ? 1 : taps / tapGoal} /> :
                finished('carrots') && <DicedCarrot className="fried-rice-pan-carrot" label="Carrot in the pan"
                  doneness={finished('soften') ? 1 : 0} arriving={previousAction === 'carrots'} />}
              {crackingEgg && <>
                <img draggable={false} src={eggScrambleArt.cracked} className={ui('fried-rice-pan-egg')} data-dropping="true" alt="" />
                <EggArt variant="opening" className={ui('fried-rice-cracking-egg')} />
              </>}
              {pouring?.item === 'rice' && <RicePour launch={pouring.launch} />}
              {sprinkling && pouring && 'launch' in pouring && <SeasoningSprinkle item={sprinkling} launch={pouring.launch} />}
              </div>
              {grabRestingSpatula && !stirStarted && !holdingSpatula && <button type="button" className={ui('fried-rice-spatula-spot fried-rice-spatula-pickup')}
                data-next="true" aria-label="Pick up the spatula" onClick={event => {
                  const keyboard = event.detail === 0
                  const bounds = event.currentTarget.getBoundingClientRect()
                  playKitchenSound('pickup')
                  setHeld({ item: 'spatula', ...kitchenPosition(keyboard ? bounds.left + bounds.width / 2 : event.clientX,
                    keyboard ? bounds.top + bounds.height / 2 : event.clientY, 'spatula') })
                  setOpenStorage(null)
                  if (keyboard) focusNext()
                }} />}
              {keepSpatula && <img draggable={false} ref={restingSpatula} src={supplies.spatula.image} className={ui('fried-rice-spatula-spot fried-rice-resting-spatula')}
                alt={grabRestingSpatula ? '' : 'Spatula set aside'} data-in-use={sweepingSpatula || holdingSpatula || undefined}
                data-clear-plate={clearingSpatula || undefined} />}
            </div>}
            {counterItem && <div className={ui('fried-rice-work-items')} data-plate-at-side={plateOnCounter && !complete || undefined}>{counterSupply(counterItem)}</div>}
          </div>
          {cursorKnife && <img draggable={false} src={supplies.knife.image} alt="" aria-hidden="true" data-item="knife" data-along={along || undefined}
            className={ui('fried-rice-held-art fried-rice-cursor-knife')} style={heldStyle} ref={node => { heldArt.current = node }}
            hidden={cutting || slidingCarrot} />}
          {held && (holdingDicedCarrot ? <DicedCarrot ref={node => { heldArt.current = node }} className="fried-rice-held-art" style={heldStyle} /> :
            holdingEgg ? <span ref={heldArt} className={ui('fried-rice-held-art fried-rice-held-egg')} style={heldStyle}>
              <EggArt variant="whole" className="block size-full" />
            </span> :
            <img draggable={false} src={supplies[held.item].image} alt="" aria-hidden="true" data-item={held.item}
              className={ui('fried-rice-held-art')} style={heldStyle} ref={node => { heldArt.current = node }} />)}
          {platePlaced && <FeedingScene active={eating} served={mealServed} serving={serving} serveMs={serveMs}
            riceRef={plateRice} onServe={cooking?.action === 'serve' && !serving ? keyboard => void serveRice(stepIndex, keyboard) : undefined}
            bites={taps} done={complete} onBite={cook} onPhase={setFeedingPhase} />}
        </section>
      </div>
      <div className={ui('fried-rice-guide-stack')}>
        <aside aria-label="Cooking guide" className={ui('pantry-panel fried-rice-guide')} style={guideStyle}>
          <div aria-live="polite" className="grid gap-3.5">
            <header className={ui('fried-rice-note-heading')}>
              <p className={ui('pantry-step activity-edge-badge')}>{complete ? 'Meal enjoyed' : `Step ${stepIndex + 1} of ${recipe.length}`}</p>
              <h2 className={ui('pantry-title ink-wiggle')}>
                {complete ? 'Yum! All finished!' : step.title}
              </h2>
            </header>
            <p>{eating ? complete ? 'A happy tummy! You cooked and shared a lovely meal.' : feedingInstruction[feedingPhase] : instruction}</p>
            {tapGoal > 1 && <div className={ui('fried-rice-progress')}>
              <p>{taps} of {tapGoal} {cooking?.action === 'chop' ? 'cuts made' : eating ? 'bites eaten' : 'stirs done'}</p>
              <progress value={taps} max={tapGoal} aria-label={`${step.title} progress`} />
            </div>}
          </div>
          <p role="status" className={supplyArt ? ui('fried-rice-retry') : 'sr-only'}>
            {supplyArt && cooking?.action === 'serve' ? supplyArt === 'loading' ? 'Getting ready to eat…' : 'Couldn’t load the mealtime artwork. Tap the plate to try again.' :
              supplyArt === 'loading' && gathering ? `Getting the ${supplies[gathering.item].label.toLowerCase()} ready…` :
              supplyArt === 'error' && gathering ? `Couldn’t load. Tap the ${supplies[gathering.item].label.toLowerCase()} to try again.` :
              mistake && gathering ? `Try the ${supplies[gathering.item].label.toLowerCase()}.` : ''}
          </p>
        </aside>
        {complete ? <button type="button" className={ui('cta pantry-continue justify-self-start')} data-next="true"
          onClick={event => { reset(); if (event.detail === 0) focusNext() }}>
          Play again
        </button> : <button type="button" className={ui('fried-rice-start-over')}
          onClick={() => { reset(); focusNext() }}>Start over</button>}
      </div>
    </div>
  </main>
}

const initialProgress = readProgress()
const chopEntryArt = [...openingArt, ...carrotPrepArt]
const scrambleStep = recipe.findIndex(step => stepKey(step) === 'cook:scramble')
const plateStep = recipe.findIndex(step => stepKey(step) === 'get:plate')
const scrambleEntryArt = [...openingArt, ...eggPrepArt, dicedCarrotArt.softened]
const cookedEggEntryArt = [...openingArt, eggScrambleArt.cooked]
const layeredRiceEntryArt = [...cookedEggEntryArt, ricePourArt.mound]
const mixRiceEntryArt = [...layeredRiceEntryArt, ...riceMixArt]
const plateEntryArt = [...openingArt, supplies.pan.image, supplies.plate.image, friedRice]

function FriedRiceGame() {
  const entryStep = initialProgress.stepIndex
  const assets = stepKey(recipe[entryStep]) === 'cook:chop' ? chopEntryArt :
    entryStep === scrambleStep ? scrambleEntryArt :
    entryStep >= feedStep ? [...openingArt, ...feedingArt] :
    entryStep >= plateStep ? plateEntryArt :
    entryStep === mixRiceStep || initialProgress.carriedMixTaps ? mixRiceEntryArt :
    entryStep >= saltStep ? layeredRiceEntryArt :
    entryStep > scrambleStep && entryStep < mixRiceStep ? cookedEggEntryArt : openingArt

  return <ActivityEntry assets={assets} label="Setting up the kitchen…" errorMessage="The kitchen couldn’t load. Please try again.">
    <FriedRice checkpoint={initialProgress} onProgress={saveProgress} />
  </ActivityEntry>
}

createRoot(document.getElementById('root')!).render(<FriedRiceGame />)
