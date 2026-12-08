import '../background-music'
import { awardBadge, prepareReplay } from '../game-progress'
import { playEffect, playRetrySound } from '../audio-settings'
import { createBrushStrokeSound } from './brush-stroke-sound'
import rinseSound from '../../assets/brush/audio/sink-water.mp3'
import squeezeSound from '../../assets/brush/audio/paste-squeeze.mp3'
import plasticTap from '../../assets/brush/audio/plastic-tap.mp3'
import glassTap from '../../assets/brush/audio/glass-tap.mp3'
import '../index.css'
import { ui } from '../ui-classes'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { InkFilters } from '../ink-filters'
import { ActivityEntry, ActivityNavigation } from '../activity-loading'
import { ActivityTitle } from '../activity-title'
import { BedtimeLink } from '../bedtime-transition'
import { bathSprite, brushFinishMouth, CleanBathScene } from '../bath-scene'
import { ToothCoating, ToothpasteFoam, ToothRowShine, frontArt } from './tooth-coating'
import { TongueMouth } from './tongue-mouth'
import { restoreToothProgress, sectionForTooth, teethPerRow, toothAt, toothCenters, toothSectionBounds } from './brush-sections'
import { loadImages } from '../image-loading'
import notePaper from '../../assets/shared/note-paper.webp'

type Point = { x: number; y: number }
type Tool = 'brush' | 'paste' | 'water'
const toolArt: Record<Tool, string> = { brush: '/brush/brush-toothbrush-v2.avif', paste: '/brush/brush-toothpaste-v2.avif', water: '/brush/brush-water.avif' }
type BrushSpot = Point & { label: string; radius: number; radiusY: number }
type Round = { title: string; hint: string; view: 'mouth' | 'tongue'; spots: BrushSpot[] }
const outsideHint = 'Gently brush back and forth over the outside of every tooth in the guide.'
const sectionLabels = ['Left side', 'Front teeth', 'Right side']
function toothSpots(upper: boolean): BrushSpot[] {
  const edges = upper ? toothSectionBounds.upper : toothSectionBounds.lower
  return edges.slice(0, -1).map((edge, index) => {
    const left = Math.max(3, edge)
    const right = Math.min(97, edges[index + 1])
    return { x: (left + right) / 2, y: upper ? 42 : 66, radius: (right - left) / 200, radiusY: .14, label: sectionLabels[index] }
  })
}
const stepOrder = [0, 1, 2, 7, 8]
const rounds: Record<number, Round | undefined> = {
  1: { title: 'Brush your top teeth', hint: outsideHint, view: 'mouth', spots: toothSpots(true) },
  2: { title: 'Brush your bottom teeth', hint: outsideHint, view: 'mouth', spots: toothSpots(false) },
  7: { title: 'Brush your tongue', hint: 'Gently move the brush from the back of your tongue toward the front.', view: 'tongue', spots: [
    { x: 53, y: 61.5, radius: .20, radiusY: .115, label: 'Tongue' },
  ] },
}
const organizerArt = '/brush/brush-organizer-caddy.avif'
const bathImages = ['/shared/bathroom.avif', bathSprite, brushFinishMouth, '/shared/bath-fixtures.webp', '/shared/bath-supplies.webp']
const gameImages = [frontArt, notePaper, '/brush/brush-sink-sage.avif', '/brush/step-toothbrush.webp', '/brush/brush-contact.webp', '/brush/brush-paste-dab.svg', organizerArt, ...Object.values(toolArt)]
const imagesForRound = (step: number) => step === 9 ? bathImages
  : step === 7 ? [...gameImages, '/brush/tongue-source.avif'] : gameImages
const saveKey = 'when-sunday.brush-teeth.v2'
prepareReplay('brush-teeth', saveKey)
// Saved spots use the same progress scale even when a round has more spots.
const spotUnits = 5000
const timePerTooth = 650
const tongueRoundTime = 2100
const pasteSqueezeTime = 1450
const spitTime = 2000
const introCoverTime = 1900
const introRevealTime = 700

function ToothpasteTransition({ revealing }: { revealing: boolean }) {
  return <div className={ui(`brush-paste-transition ${revealing ? 'is-revealing' : 'is-covering'}`)}
    style={{ '--brush-wipe-time': `${revealing ? introRevealTime : introCoverTime}ms` } as CSSProperties} aria-hidden="true">
    {!revealing && <>
      <div className={ui("brush-paste-scene")}>
        <img className={ui("brush-transition-brush")} src={toolArt.brush} alt="" draggable={false} />
        <div className={ui("brush-transition-tube")}><img src={toolArt.paste} alt="" draggable={false} /><span /></div>
        <span className={ui("brush-paste-stream")} />
      </div>
      <div className={ui("brush-paste-cover")} />
    </>}
  </div>
}

function ToothpasteSqueeze({ duration }: { duration: number }) {
  return <div className={ui("brush-squeeze")} style={{ '--brush-squeeze-time': `${duration}ms` } as CSSProperties} aria-hidden="true">
    <img className={ui("brush-squeeze-brush")} src={toolArt.brush} alt="" draggable={false} />
    <span className={ui("brush-squeezing-tube")}><img src={toolArt.paste} alt="" draggable={false} /></span>
    <span className={ui("brush-squeezing-stream")} />
    <span className={ui("brush-paste-dab")} />
  </div>
}

function SpitAnimation({ start }: { start: Point | null }) {
  return <svg className={ui("brush-spit-animation")} viewBox="0 0 100 66.667" aria-hidden="true"
    style={{ '--pour-start-x': `${start?.x ?? 71}px`, '--pour-start-y': `${start?.y ?? 29}px` } as CSSProperties}>
    <defs>
      <linearGradient id="brush-pour-water" x1="1" y1="0" x2="0" y2="1">
        <stop stopColor="#f3fbf8" stopOpacity=".9" />
        <stop offset=".42" stopColor="#bddbdc" stopOpacity=".6" />
        <stop offset="1" stopColor="#dcefeb" stopOpacity=".24" />
      </linearGradient>
      <linearGradient id="brush-runoff-water" x1="0" y1="0" x2="1" y2="0">
        <stop stopColor="#81b7bf" stopOpacity=".18" />
        <stop offset=".32" stopColor="#d5efed" stopOpacity=".68" />
        <stop offset=".56" stopColor="#fffef8" stopOpacity=".85" />
        <stop offset="1" stopColor="#8abfc5" stopOpacity=".3" />
      </linearGradient>
    </defs>
    <g className="brush-mouth-water">
      <path d="M56.4 14.8C52.9 15 49.1 18.4 48.4 22.6Q49.8 24 51.8 22.8C52.5 19.7 54 17.7 56.8 16.7Z" fill="url(#brush-pour-water)" stroke="#9bc8ca" strokeOpacity=".35" strokeWidth=".12" />
      <path className="brush-water-glint" d="M56.2 15.4C53.1 15.9 50.5 19 49.8 22.5" pathLength="1"
        fill="none" stroke="#fffef8" strokeOpacity=".9" strokeWidth=".4" strokeLinecap="round" />
      <path d="M56.1 16.3Q52.4 17.8 51 22.6" fill="none" stroke="#b0d8dc" strokeWidth=".32" />
      <ellipse cx="50" cy="22.9" rx="2.4" ry=".65" fill="#e4f3ef" fillOpacity=".7" />
      {[[-2.8, -1.5], [-1.4, -2.2], [1.7, -1.7], [3, -.8]].map(([x, y], index) =>
        <path key={x} className="brush-rinse-splash" d={`M${50 + x * .4} 22.8q${x * .5} ${y * 1.5} ${x} ${y}`}
          fill="none" stroke="#eaf7f4" strokeWidth=".3" strokeLinecap="round" style={{ animationDelay: `${280 + index * 55}ms` }} />)}
    </g>
    <g className="brush-rinse-runoff">
      <path d="M48.8 23.1Q50 23.8 51.6 23.1C53.2 27 51.3 29 52.4 32C52 38 50.1 39 50.7 45S49.1 53.1 50.3 58.5L48.8 58.5C48.1 52 49.7 49 48.6 44S49.5 36 48.1 31.5Q49.5 27 48.8 23.1Z" fill="url(#brush-runoff-water)" />
      <path className="brush-water-glint" d="M50.4 24Q51.8 27 50.6 32Q51.3 37 50 42T49.7 51L49.5 57.8" pathLength="1" fill="none" stroke="#fffef8" strokeOpacity=".8" strokeWidth=".25" strokeLinecap="round" />
      <path d="M45.8 31.4Q47.4 34.5 46.7 39.4M55 31.5Q53.4 35 54 38.1" fill="none" stroke="url(#brush-runoff-water)" strokeWidth=".6" strokeLinecap="round" />
    </g>
    <g className="brush-spit-pour">
      <image href={toolArt.water} x="-8" y="-9.1" width="16" height="18.2" />
    </g>
    {[[-5.2, .3, .54], [-3, 1.5, .78], [-1, .9, .55], [1.4, 1.6, .83], [3.2, .1, .48], [5.1, 1, .44], [-2, 1, .36], [2, .8, .5], [-.5, .2, .32], [3.6, .5, .35], [-3.8, .3, .4], [.6, 1, .6]].map(([x, y, radius], index) =>
      <ellipse key={x} className="brush-spit-drop" cx={50 + x} cy={25 + y} rx={radius} ry={radius * 1.2}
        fill="#fffdf4" stroke="#e0ebe2" strokeWidth=".12"
        style={{ '--spit-drift': `${-x * .65}px`, animationDelay: `${310 + index * 55}ms` } as CSSProperties} />)}
    <g className="brush-rinse-ripple" fill="none" stroke="#a4c6c4" strokeWidth=".16">
      <ellipse cx="49.5" cy="59" rx="3.7" ry=".8" />
      <ellipse cx="49.5" cy="59" rx="2.3" ry=".45" stroke="#fffef8" strokeWidth=".26" />
      <path d="M47.5 58.6q-1-1.9-2.1-1.7m6.1 1.7q.9-1.6 1.8-1.8" stroke="#d2e6e1" strokeWidth=".28" strokeLinecap="round" />
    </g>
  </svg>
}

type BrushCheckpoint = { step: number; amounts: number[]; started: boolean }

function saveCheckpoint(checkpoint: BrushCheckpoint) {
  try { localStorage.setItem(saveKey, JSON.stringify(checkpoint)) } catch { /* Storage can be unavailable. */ }
}

function readSave(): BrushCheckpoint {
  try {
    const data = JSON.parse(localStorage.getItem(saveKey) ?? 'null')
    if (data && Number.isInteger(data.step) && data.step >= 0 && data.step <= 10) {
      if (data.step >= 3 && data.step <= 6) return { step: 7, amounts: [0], started: true }
      const step = data.step === 10 ? 9 : data.step
      const length = rounds[step]?.spots.length ?? 4
      const savedAmounts: unknown[] = Array.isArray(data.amounts) ? data.amounts : []
      const amountAt = (index: number) => {
        const value = savedAmounts[index]
        return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(spotUnits, value)) : 0
      }
      const amounts = step === 1 || step === 2
        ? restoreToothProgress(Array.from(savedAmounts.slice(0, teethPerRow), (_, i) => amountAt(i)))
        : Array.from({ length }, (_, i) => amountAt(i))
      return { step, started: data.started === true || step > 0, amounts }
    }
  } catch { /* A new game also works with browser storage turned off. */ }
  return { step: 0, amounts: [0, 0, 0, 0], started: false }
}

function BrushTeeth() {
  const [startFresh] = useState(() => new URLSearchParams(window.location.search).get('start') === '1')
  const [saved] = useState<BrushCheckpoint>(() => startFresh ? { step: 0, amounts: [0, 0, 0, 0], started: false } : readSave())
  const [intro, setIntro] = useState<'face' | 'cover' | 'reveal' | 'game'>(saved.started ? 'game' : 'face')
  const [step, setStep] = useState(saved.step)
  const [amounts, setAmounts] = useState(saved.amounts)
  const [held, setHeld] = useState<Tool | null>(null)
  const [applyingPaste, setApplyingPaste] = useState(false)
  const [spitState, setSpitState] = useState<'ready' | 'spitting' | 'done'>('ready')
  const spitting = spitState === 'spitting'
  const spitDone = spitState === 'done'
  const [toolFeedback, setToolFeedback] = useState<{ tool: Tool | null; attempt: number } | null>(null)
  const [stageLoad, setStageLoad] = useState<'loading' | 'error' | null>(null)
  const loadingStage = useRef(false)
  const picked = held === 'brush'
  const heldRef = useRef<Tool | null>(held)
  heldRef.current = held
  const cursor = useRef<HTMLDivElement>(null)
  const mousePosition = useRef<Point | null>(null)
  const scene = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLElement>(null)
  const skipPointerClick = useRef(false)
  const homeTip = useRef<HTMLDialogElement>(null)
  const stepTitle = useRef<HTMLHeadingElement>(null)
  const focusGame = useRef(false)
  const spotButton = useRef<HTMLButtonElement>(null)
  const mouthTarget = useRef<HTMLButtonElement>(null)
  const rinseStart = useRef<Point | null>(null)
  const keyboardAdvance = useRef(false)
  const stroke = useRef<{ x: number; y: number; time: number } | null>(null)
  const started = intro !== 'face'
  const checkpoint = useRef<BrushCheckpoint>({ step, amounts, started })
  checkpoint.current = { step: spitDone ? 9 : step, amounts, started }
  const round = rounds[step]
  const front = !round || round.view === 'mouth'
  const stepNumber = stepOrder.indexOf(step) + 1
  const requiredTool: Tool | null = step === 0 ? 'paste' : round ? 'brush' : step === 8 ? 'water' : null
  const toothRound = step === 1 || step === 2
  const nextUnbrushed = amounts.findIndex(amount => amount < spotUnits)
  const spotIndex = toothRound && nextUnbrushed >= 0 ? sectionForTooth(nextUnbrushed) : nextUnbrushed
  const spot = round?.spots[spotIndex]
  const complete = Boolean(round && !spot)
  const stepDone = complete || spitDone
  const rinsed = spitDone
  const finished = step === 9
  useEffect(() => {
    if (finished || spitDone) awardBadge('brush-teeth')
    if (!stepDone || finished) return
    const timer = window.setTimeout(() => {
      keyboardAdvance.current = document.activeElement === document.body || Boolean(scene.current?.contains(document.activeElement))
      void go(spitDone ? 9 : stepOrder[stepNumber])
    }, 400)
    return () => window.clearTimeout(timer)
  }, [step, stepDone, finished, spitDone])
  const toolsDisabled = stepDone || finished || applyingPaste || spitting
  const total = amounts.reduce((sum, amount) => sum + amount, 0)
  const timePerTarget = toothRound ? timePerTooth : tongueRoundTime
  const roundUnits = (toothRound ? teethPerRow : 1) * spotUnits
  const areaAmounts = toothRound ? amounts.filter((_, tooth) => sectionForTooth(tooth) === spotIndex) : []
  const brushedPercent = total / roundUnits * 100
  const foamSpots = step >= 1 && step <= 8 && !spitDone
    ? ([1, 2] as const).flatMap(row => step < row ? [] : (row === 1 ? toothCenters.upper : toothCenters.lower).map((x, tooth) => {
      const lower = row === 2
      const fromCenter = Math.abs(x - 50) / 50
      const gumline = lower ? 78 - fromCenter * 11 : 28 + fromCenter * 9
      const pileY = (lower ? 58 : 48) - fromCenter * 3
      const jawY = (position: number) => step === 7 ? .89 * position + (lower ? 12.09 : -1.36) : position
      const behindTongue = step === 7 && lower && fromCenter < .3
      return {
        x: step === 7 ? 50 + (x - 50) * .94 : x,
        y: jawY(gumline),
        lower,
        // The tongue overlaps the middle of the lower row in the open mouth.
        pileY: jawY(pileY) + (step === 7 && lower ? Math.max(0, 8 - fromCenter * 12.5) : 0) + (behindTongue ? 4 : 0),
        widthScale: .44,
        level: behindTongue ? .36 : step > row ? 1 : (amounts[tooth] ?? 0) / spotUnits,
      }
    }))
    : []
  if (step === 7) {
    for (const x of [43, 53, 63]) {
      foamSpots.push({ x, y: 59, lower: false, pileY: 62, widthScale: 1, level: total / roundUnits * (x === 53 ? .35 : .65) })
    }
  }
  useEffect(() => {
    if (!startFresh) return
    saveCheckpoint(checkpoint.current)
    const url = new URL(window.location.href)
    url.searchParams.delete('start')
    window.history.replaceState(window.history.state, '', url)
  }, [startFresh])

  // Save on a short debounce and immediately when leaving the page.
  useEffect(() => {
    const save = () => saveCheckpoint(checkpoint.current)
    const timeout = window.setTimeout(save, 200)
    window.addEventListener('pagehide', save)
    return () => { window.clearTimeout(timeout); window.removeEventListener('pagehide', save) }
  }, [step, amounts, started, spitDone])

  useEffect(() => {
    if (!applyingPaste) return
    const timer = window.setTimeout(() => {
      playEffect(plasticTap, .20)
      go(1)
    }, pasteSqueezeTime)
    return () => window.clearTimeout(timer)
  }, [applyingPaste])

  useEffect(() => {
    if (!spitting) return
    const timer = window.setTimeout(finishRinse, spitTime)
    return () => window.clearTimeout(timer)
  }, [spitting])

  useEffect(() => {
    if (intro === 'game' && focusGame.current) {
      focusGame.current = false
      stepTitle.current?.focus()
    }
    if (intro !== 'cover' && intro !== 'reveal') return
    const covering = intro === 'cover'
    const timer = window.setTimeout(() => setIntro(covering ? 'reveal' : 'game'), covering ? introCoverTime : introRevealTime)
    return () => window.clearTimeout(timer)
  }, [intro])

  useEffect(() => {
    if (!picked) return
    const point = mousePosition.current
    if (point && cursor.current) showHeldTool(point)
    else if (!point) spotButton.current?.focus()
  }, [step, picked])

  useEffect(() => {
    if (!keyboardAdvance.current) return
    keyboardAdvance.current = false
    ;(spotButton.current ?? stepTitle.current)?.focus()
  }, [intro, step, stepDone])

  useEffect(() => {
    if (!stepDone) return
    if (heldRef.current === 'brush') playEffect(plasticTap, .20)
    heldRef.current = null
    setHeld(null)
    setToolFeedback(null)
    hideHeldTool()
    stroke.current = null
  }, [stepDone])

  async function prepare(images: readonly string[]) {
    if (loadingStage.current) return false
    loadingStage.current = true
    setStageLoad('loading')
    try {
      await loadImages(images)
      setStageLoad(null)
      return true
    } catch {
      setStageLoad('error')
      return false
    } finally {
      loadingStage.current = false
    }
  }

  async function go(next: number) {
    if (!await prepare(next === 0 ? bathImages : imagesForRound(next))) return
    const freshAmounts = Array<number>(next === 1 || next === 2 ? teethPerRow : rounds[next]?.spots.length ?? 4).fill(0)
    stroke.current = null
    skipPointerClick.current = false
    if (cursor.current) cursor.current.hidden = true
    setStep(next)
    setAmounts(freshAmounts)
    setHeld(next >= 1 && next <= 7 ? 'brush' : null)
    setToolFeedback(null)
    setApplyingPaste(false)
    setSpitState('ready')
    if (next === 0) {
      setIntro('face')
      checkpoint.current = { step: 0, amounts: freshAmounts, started: false }
      saveCheckpoint(checkpoint.current)
    }
  }

  const [brushingAudio] = useState(createBrushStrokeSound)
  useEffect(() => {
    window.addEventListener('blur', brushingAudio.stop)
    window.addEventListener('pagehide', brushingAudio.stop)
    return () => {
      window.removeEventListener('blur', brushingAudio.stop)
      window.removeEventListener('pagehide', brushingAudio.stop)
      brushingAudio.dispose()
    }
  }, [brushingAudio])
  useEffect(() => { brushingAudio.stop() }, [step, stepDone, held, brushingAudio])

  function stopStroke() {
    stroke.current = null
    brushingAudio.stop()
  }

  function addTime(index: number, elapsed: number) {
    if (elapsed <= 0 || nextUnbrushed < 0 || !(amounts[index] < spotUnits)
      || (toothRound ? sectionForTooth(index) !== spotIndex : index !== spotIndex)) return false
    setAmounts(previous => {
      const firstUnbrushed = previous.findIndex(amount => amount < spotUnits)
      if (firstUnbrushed < 0 || (toothRound ? sectionForTooth(firstUnbrushed) !== sectionForTooth(index) : firstUnbrushed !== index)) return previous
      if (previous[index] >= spotUnits) return previous
      return previous.map((amount, i) => i === index ? Math.min(spotUnits, amount + elapsed * spotUnits / timePerTarget) : amount)
    })
    return true
  }

  function move(event: PointerEvent<HTMLElement>) {
    if (!scene.current || !spot || !picked) return
    const rect = scene.current.getBoundingClientRect()
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    keyboardAdvance.current = false
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const time = performance.now()
    const last = stroke.current
    stroke.current = { x, y, time }
    if (!last || Math.hypot(x - last.x, y - last.y) < 1) return
    if (step === 7 && y <= last.y) { brushingAudio.stop(); return }
    const radiusX = rect.width * spot.radius
    const radiusY = rect.height * spot.radiusY
    const dx = (spot.x * rect.width / 100 - x) / radiusX
    const dy = (spot.y * rect.height / 100 - y) / radiusY
    const inside = round?.view === 'tongue' ? Math.hypot(dx, dy) <= 1
      : Math.hypot(Math.max(0, Math.abs(dx) - .82) / .18, Math.max(0, Math.abs(dy) - .64) / .36) <= 1
    if (!inside) { brushingAudio.stop(); return }
    const target = toothRound ? toothAt(x / rect.width * 100, step === 1) : spotIndex
    if (target >= 0 && addTime(target, Math.min(80, time - last.time))) {
      brushingAudio.stroke(Math.hypot(x - last.x, y - last.y) / Math.max(1, time - last.time))
    } else brushingAudio.stop()
  }

  function showToolFeedback(tool: Tool | null) {
    if (toolsDisabled) return
    playRetrySound()
    heldRef.current = null
    setHeld(null)
    hideHeldTool()
    setToolFeedback(previous => ({ tool, attempt: (previous?.attempt ?? 0) + 1 }))
  }

  function grab(tool: Tool) {
    if (toolsDisabled) return false
    if (tool !== requiredTool) {
      showToolFeedback(tool)
      return false
    }
    if (heldRef.current !== tool) playEffect(tool === 'water' ? glassTap : plasticTap, tool === 'water' ? .17 : .20)
    if (tool === 'brush') brushingAudio.prepare()
    heldRef.current = tool
    setHeld(tool)
    setToolFeedback(null)
    return true
  }

  function useTool(tool: Tool | null) {
    if (toolsDisabled || spitState !== 'ready' || (step !== 0 && step !== 8)) return
    if (tool !== requiredTool) { showToolFeedback(tool); return }
    playEffect(step === 0 ? squeezeSound : rinseSound, step === 0 ? .26 : .38)
    if (step === 0) {
      brushingAudio.prepare()
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { go(1); return }
      setApplyingPaste(true)
      setHeld(null)
      setToolFeedback(null)
    } else {
      heldRef.current = null
      setHeld(null)
      setToolFeedback(null)
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) finishRinse()
      else setSpitState('spitting')
    }
  }

  function finishRinse() {
    checkpoint.current = { ...checkpoint.current, step: 9 }
    saveCheckpoint(checkpoint.current)
    setSpitState('done')
  }

  function showHeldTool(point: Point) {
    if (!cursor.current) return
    cursor.current.hidden = false
    cursor.current.style.transform = `translate(${point.x}px, ${point.y}px) rotate(var(--held-angle, 0deg))`
  }

  function positionTool(event: PointerEvent<HTMLElement>) {
    if (toolsDisabled) { hideHeldTool(); return }
    if (!stage.current) return
    const rect = stage.current.getBoundingClientRect()
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top }
    const inside = point.x >= 0 && point.y >= 0 && point.x < rect.width && point.y < rect.height
    mousePosition.current = inside && event.pointerType === 'mouse' ? point : null
    if (inside && heldRef.current) showHeldTool(point)
    else if (cursor.current) cursor.current.hidden = true
  }

  function hideHeldTool() {
    mousePosition.current = null
    if (cursor.current) cursor.current.hidden = true
  }

  const toothpasteTarget = step === 0 && !applyingPaste ? (held === 'paste' ? 'brush' : 'paste') : null

  function counterTool(tool: Tool) {
    const wrongItem = !toolsDisabled && toolFeedback?.tool === tool
    const guided = toothpasteTarget === tool
    return <button className={ui(`brush-counter-tool brush-counter-${tool}`)} data-wrong={wrongItem} data-brush-target={step === 0 && tool === 'brush' ? '' : undefined} aria-label={step === 0 && tool === 'brush' && held === 'paste' ? 'Put toothpaste on the toothbrush' : `Pick up ${tool === 'brush' ? 'toothbrush' : tool === 'paste' ? 'toothpaste' : 'glass of water'}`} aria-pressed={held === tool} disabled={toolsDisabled}
      onClick={event => {
        const handled = skipPointerClick.current && event.detail > 0
        skipPointerClick.current = false
        if (handled || toolsDisabled) return
        if (step === 0 && tool === 'brush' && held === 'paste') { useTool('paste'); return }
        if (grab(tool) && step === 8 && event.detail === 0) mouthTarget.current?.focus()
      }}
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary || toolsDisabled) return
        skipPointerClick.current = false
        if (step === 0 && tool === 'brush' && held === 'paste') {
          useTool('paste')
          skipPointerClick.current = true
          return
        }
        event.preventDefault()
        if (!grab(tool)) { skipPointerClick.current = true; return }
        event.currentTarget.setPointerCapture(event.pointerId)
        stroke.current = null
      }}
      onPointerMove={event => { positionTool(event); move(event) }}
      onPointerCancel={stopStroke}
      onLostPointerCapture={stopStroke}
      onPointerUp={event => {
        stopStroke()
        if (tool === 'brush' && heldRef.current === tool) brushingAudio.prepare()
        if (event.pointerType === 'mouse') positionTool(event)
        else hideHeldTool()
        const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-brush-target]')
        if (target && heldRef.current === tool && !toolsDisabled) {
          useTool(tool)
          skipPointerClick.current = true
        }
      }}>
      <img src={toolArt[tool]} alt="" draggable={false} />
      {tool === 'brush' && round && <span className={ui("brush-bristle-tip")} aria-hidden="true">
        <span className={ui("brush-paste-dab")} />
      </span>}
      <span className={ui("brush-tool-label")}>{guided ? (tool === 'brush' ? 'Tap toothbrush' : 'Tap toothpaste') : tool === 'brush' ? 'Toothbrush' : tool === 'paste' ? 'Toothpaste' : 'Water'}</span>
      {wrongItem && <b key={toolFeedback.attempt} className={ui("activity-tool-x")} aria-hidden="true">×</b>}
    </button>
  }

  const title = step === 0 ? 'Add toothpaste' : step === 8 ? 'Spit out the toothpaste' : round?.title
  const hint = step === 0 ? applyingPaste ? 'A little toothpaste goes on the brush.' : held === 'paste' ? 'Now tap the toothbrush.' : 'Tap the toothpaste first. Then tap the toothbrush.'
    : step === 8 ? spitDone ? 'All done! Great brushing.' : spitting ? 'Spit gently into the sink.' : held === 'water' ? 'Tap the mouth to spit out the toothpaste.' : 'Pick up the glass of water, then tap the mouth to spit.'
      : picked || complete ? round?.hint : 'Tap the toothbrush, then brush where you see the circle.'
  const toolHint = requiredTool === 'paste' ? 'Use the toothpaste first.'
    : requiredTool === 'brush' ? 'Pick up the toothbrush to keep brushing.'
      : 'Pick up the glass of water.'

  const introWipe = (intro === 'cover' || intro === 'reveal') && <ToothpasteTransition revealing={intro === 'reveal'} />

  if (intro === 'face' || intro === 'cover' || finished) return <main className={ui("wash-page wash-activity activity-type brush-bookend")} inert={intro === 'cover'}>
    <InkFilters />
    <a href="/" className={ui("wash-back")} aria-label="Back to home"><svg className={ui("ink-wiggle")} viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M29 18c-5 1-14 0-22 0m0 0 8-8m-8 8 8 8" /></svg></a>
    <div className={ui(finished ? "brush-welcome-scene activity-finish" : "brush-welcome-scene")}>
      <CleanBathScene smile={finished ? 'after-brushing' : 'before-brushing'} />
      <div className={ui("message-box")}>
        <h1 ref={stepTitle} tabIndex={-1} className={ui("ink-wiggle activity-heading-focus")}>{finished ? <>All clean!<br />Ready to smile!</> : <>Bath done!<br />Brush time!</>}</h1>
        <p>{finished ? 'You washed up and brushed your teeth. You earned the Brush Teeth badge!' : 'Uh-oh, a little bad breath! Let’s brush for clean teeth and fresher breath.'}</p>
        {stageLoad && <p aria-live="polite">{stageLoad === 'loading' ? 'Getting the pictures ready…' : 'The pictures didn’t load. Please try again.'}</p>}
        {finished ? <div className="flex flex-wrap gap-x-3 gap-y-1">
          <BedtimeLink className={ui("cta cta-brush")}>Bedtime</BedtimeLink>
        </div> : <button className={ui("cta cta-brush")} disabled={intro === 'cover' || stageLoad === 'loading'}
          onPointerEnter={() => { void loadImages(gameImages).catch(() => {}) }}
          onFocus={() => { void loadImages(gameImages).catch(() => {}) }} onClick={async event => {
          focusGame.current = event.detail === 0
          if (!await prepare(gameImages)) return
          setIntro(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'game' : 'cover')
        }}>Let’s brush our teeth</button>}
        {!finished && <div><ActivityNavigation game="brush-teeth" /></div>}
      </div>
    </div>
    {introWipe}
  </main>

  return <main className={ui("brush-page brush-activity activity-type activity-title-layout")} inert={intro === 'reveal'}>
    <InkFilters />
    <a href="/" className={ui("brush-back")} aria-label="Back to home"><svg className={ui("ink-wiggle")} viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M29 18c-5 1-14 0-22 0m0 0 8-8m-8 8 8 8" /></svg></a>
    <ActivityTitle>Brush Up</ActivityTitle>
    <div className={ui("brush-layout")}>
      <div className={ui("brush-scene-frame")}>
        <section ref={stage} className={ui("brush-stage brush-sink-stage")} data-applying-paste={applyingPaste} data-spitting={spitting} aria-busy={applyingPaste || spitting} aria-label="Toothbrushing game" onPointerMove={positionTool} onPointerLeave={hideHeldTool}>
          {round && <p id="brush-keyboard-hint" className={ui("brush-keyboard-hint")}>
            {step === 7 ? 'Hold the down arrow to brush.' : 'Hold an arrow key to brush.'}
          </p>}
          <div ref={scene} className={ui(`brush-picture brush-${round?.view ?? 'mouth'}`)}
            onPointerDown={event => {
              if (!round || !picked || complete || event.button !== 0 || !event.isPrimary) return
              event.preventDefault()
              event.currentTarget.setPointerCapture(event.pointerId)
              stopStroke()
              brushingAudio.prepare()
              move(event)
            }} onPointerMove={move} onPointerUp={event => {
              stopStroke()
              if (round && picked && event.pointerType !== 'mouse') brushingAudio.prepare()
            }} onPointerCancel={stopStroke} onLostPointerCapture={stopStroke}>
            {front ? <>
              <img src={frontArt} alt="Top and bottom teeth with pink gums" draggable={false} />
              <ToothCoating step={step} progress={amounts.map(amount => amount / spotUnits)} rinsed={rinsed} />
            </> : <TongueMouth progress={total / roundUnits} />}
            {foamSpots.length > 0 && <ToothpasteFoam spots={foamSpots} />}
            {step === 8 && spitState === 'ready' && <button ref={mouthTarget} type="button" className={ui("brush-rinse-mouth")}
              data-ready={held === 'water'} aria-label="Spit out the toothpaste" aria-describedby="brush-technique"
              onClick={event => {
                keyboardAdvance.current = event.detail === 0 && heldRef.current === 'water'
                const rect = stage.current?.getBoundingClientRect()
                rinseStart.current = event.detail && rect?.width
                  ? { x: (event.clientX - rect.left) * 100 / rect.width, y: (event.clientY - rect.top) * 100 / rect.width }
                  : null
                useTool(heldRef.current)
              }} />}
            {rinsed && <><ToothRowShine upper /><ToothRowShine upper={false} /></>}
            {spot && <button ref={spotButton} type="button" className={ui("brush-zone")} style={{
              left: spot.x + '%',
              top: spot.y + '%',
              width: `${200 * spot.radius}%`,
              height: `${200 * spot.radiusY}%`,
            }}
              aria-label={`Brush area ${spotIndex + 1}: ${spot.label.toLowerCase()}`} aria-describedby="brush-keyboard-hint brush-technique" disabled={!picked}
              onKeyDown={event => {
                if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
                event.preventDefault()
                if (step === 7 && event.key !== 'ArrowDown') return
                keyboardAdvance.current = true
                brushingAudio.prepare()
                if (addTime(nextUnbrushed, 80)) brushingAudio.stroke(.45)
              }}
              onKeyUp={brushingAudio.stop} onBlur={brushingAudio.stop}>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                {round?.view === 'tongue'
                  ? <ellipse cx="50" cy="50" rx="49" ry="49" pathLength="1" vectorEffect="non-scaling-stroke" />
                  : <rect x="1" y="1" width="98" height="98" rx="9" ry="18" pathLength="1" vectorEffect="non-scaling-stroke" />}
              </svg>
            </button>}
          </div>
          {spitting && <SpitAnimation start={rinseStart.current} />}
          <div className={ui("brush-counter-tools")} role="group" aria-label="Grab a brushing tool">
            <div className={ui("brush-organizer")}>
              <img className={ui("brush-organizer-art")} src={organizerArt} alt="" draggable={false} />
              {counterTool('brush')}
              {counterTool('paste')}
              <img className={ui("brush-organizer-art brush-organizer-front")} src={organizerArt} alt="" draggable={false} />
            </div>
            {counterTool('water')}
          </div>
          {applyingPaste && <ToothpasteSqueeze duration={pasteSqueezeTime} />}
          {held && <div ref={cursor} className={ui(`brush-held brush-held-${held}`)} data-pose={held === 'brush' ? 'contact' : undefined}
            data-tongue={held === 'brush' && step === 7} hidden aria-hidden="true">
            <img draggable={false} src={held === 'brush' ? '/brush/brush-contact.webp' : toolArt[held]} alt="" />
            <span className={ui("brush-grip")} />
          </div>}

        </section>
      </div>
      <section className={ui("brush-panel brush-simple-panel")} aria-labelledby="brush-title"
        style={{ '--activity-note-paper': `url(${notePaper})` } as CSSProperties}>
        <div className={ui("brush-step-label activity-edge-badge")}>
          <img draggable={false} src={step === 0 ? toolArt.paste : step === 8 ? toolArt.water : '/brush/step-toothbrush.webp'} alt="" />
          <span>Step <strong>{stepNumber}</strong> of {stepOrder.length}</span>
        </div>
        <header className={ui("activity-note-heading")}>
          <h2 id="brush-title" ref={stepTitle} tabIndex={-1} className={ui("brush-step-title ink-wiggle activity-heading-focus")}>{title}</h2>
        </header>
        <p id="brush-technique" className={ui("brush-hint")} aria-live={step === 0 || step === 8 ? 'polite' : undefined}>{hint}</p>
        {round && <div className={ui("brush-progress")}>
          {spot && toothRound && <span className={ui("brush-current-spot")} role="status">
            {spot.label} ({spotIndex + 1}/{round.spots.length}) · {areaAmounts.filter(amount => amount >= spotUnits).length}/{areaAmounts.length} teeth brushed
          </span>}
          <strong>{Math.floor(brushedPercent)}% brushed</strong>
          <progress aria-label={title} value={brushedPercent} max={100} />
        </div>}
        <p className={stageLoad || (toolFeedback && !toolFeedback.tool) ? ui("brush-status activity-feedback") : "sr-only"}
          data-wrong={stageLoad === 'error' || Boolean(toolFeedback && !toolFeedback.tool)} role="status">
          {stageLoad === 'loading' ? 'Getting the pictures ready…' : stageLoad === 'error' ? 'The pictures didn’t load. Please try again.' : toolFeedback ? toolHint : ''}
        </p>
        <div className={ui("brush-actions")}>
          <ActivityNavigation game="brush-teeth" />
          {stepDone && stageLoad === 'error' && <button className={ui("cta cta-brush")}
              onPointerEnter={() => { void loadImages(imagesForRound(spitDone ? 9 : stepOrder[stepNumber])).catch(() => {}) }}
              onFocus={() => { void loadImages(imagesForRound(spitDone ? 9 : stepOrder[stepNumber])).catch(() => {}) }}
              onClick={event => { keyboardAdvance.current = event.detail === 0; void go(spitDone ? 9 : stepOrder[stepNumber]) }}>Retry loading</button>}
            {step === 7 && <button type="button" className={ui("brush-tip-button")} aria-haspopup="dialog" onClick={() => homeTip.current?.showModal()}>
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
                <path d="M12 2.5a6.5 6.5 0 0 0-4.7 11c.8.9 1.5 1.8 1.7 3h6c.2-1.2.9-2.1 1.7-3A6.5 6.5 0 0 0 12 2.5Z" />
                <path d="M9.5 19h5M10.5 21.5h3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <span>Home tip</span>
            </button>}
        </div>
      </section>
    </div>
    <dialog ref={homeTip} className={ui("wash-reset-dialog brush-tip-dialog")} aria-labelledby="brush-home-tip-title" aria-describedby="brush-home-tip-body">
      <h2 id="brush-home-tip-title">Brush every side</h2>
      <ul id="brush-home-tip-body" className={ui("brush-tip-list")} role="list">
        <li>Outside of your teeth</li>
        <li>Inside of your teeth</li>
        <li>Bumpy parts you chew with</li>
      </ul>
      <form method="dialog" className="flex justify-center">
        <button className={ui("cta cta-brush")} autoFocus>Got it</button>
      </form>
    </dialog>
    {introWipe}
  </main>
}

const initialSave = new URLSearchParams(window.location.search).get('start') === '1' ? null : readSave()
createRoot(document.getElementById('root')!).render(
  <ActivityEntry assets={initialSave?.started ? imagesForRound(initialSave.step) : bathImages} label="Getting your toothbrush ready…" errorMessage="The pictures couldn’t load. Please try again.">
    <BrushTeeth />
  </ActivityEntry>,
)
