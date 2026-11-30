import { playKitchenSound } from './kitchen-sounds'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react'
import { brushFinishMouth } from '../bath-scene'
import { ui } from '../ui-classes'
import { biteGoal, nextFeedingPhase, type FeedingAction, type FeedingPhase } from './feeding-state'
import face from '../../assets/fried-rice/character/eating-face.webp'
import jersey from '../../assets/fried-rice/character/eating-jersey.webp'
import open from '../../assets/fried-rice/character/eating-mouth-open.webp'
import chewing from '../../assets/fried-rice/character/eating-mouth-chew.webp'
import spoon from '../../assets/fried-rice/tools/spoon.webp'
import spoonRice from '../../assets/fried-rice/tools/spoon-rice.webp'
import fork from '../../assets/fried-rice/tools/fork.webp'
import plate from '../../assets/fried-rice/tools/plate.webp'
import rice from '../../assets/fried-rice/food/fried-rice.webp'

export const feedingArt = [face, jersey, brushFinishMouth, open, chewing, spoon, spoonRice, fork, plate, rice]

function nearTarget(point: { x: number; y: number }, target: HTMLElement | null, padding: number) {
  if (!target) return false
  const bounds = target.getBoundingClientRect()
  const x = (point.x - bounds.left - bounds.width / 2) / (bounds.width / 2 + padding)
  const y = (point.y - bounds.top - bounds.height / 2) / (bounds.height / 2 + padding)
  return x * x + y * y <= 1
}

const mealGuide = <svg className={ui('fried-rice-pan-guide')} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  <ellipse cx="50" cy="50" rx="47" ry="45" pathLength="1.875" vectorEffect="non-scaling-stroke"
    className={ui('fried-rice-pan-guide-dashes')} />
</svg>

export function FeedingScene({ active, served, serving, serveMs, riceRef, onServe, bites, done, onBite, onPhase }: {
  active: boolean; served: boolean; serving: boolean; serveMs: number; riceRef: RefObject<HTMLImageElement | null>;
  onServe?: (keyboard: boolean) => void; bites: number; done: boolean;
  onBite: (keyboard: boolean) => void; onPhase: (phase: FeedingPhase) => void
}) {
  const [phase, setPhase] = useState<FeedingPhase>('rest')
  const [utensil, setUtensil] = useState<'spoon' | 'fork'>('spoon')
  const current = useRef(phase)
  const scene = useRef<HTMLDivElement>(null)
  const tool = useRef<HTMLSpanElement>(null)
  const mouth = useRef<HTMLButtonElement>(null)
  const mouthArt = useRef<HTMLImageElement>(null)
  const scoopPointer = useRef<{ x: number; y: number } | null>(null)
  const dish = useRef<HTMLButtonElement>(null)
  const pickup = useRef<HTMLButtonElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const pickupPoint = useRef<{ x: number; y: number } | null>(null)
  const callback = useRef(onBite)
  callback.current = onBite
  const busy = phase === 'scooping' || phase === 'feeding' || phase === 'chewing'
  const mouthOpen = !done && (phase === 'loaded' || phase === 'feeding')
  const chewingNow = !done && phase === 'chewing'
  const hasScooped = phase === 'loaded' || phase === 'feeding' || chewingNow
  const remaining = done ? 0 : Math.max(0, 1 - (bites + (hasScooped ? 1 : 0)) / biteGoal)

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => { onPhase(phase) }, [phase, onPhase])
  useLayoutEffect(() => {
    if (active && !done && current.current === 'rest') {
      current.current = 'empty'
      setPhase('empty')
    }
  }, [active, done])

  function change(action: FeedingAction) {
    const next = nextFeedingPhase(current.current, action)
    if (next === current.current || done) return false
    current.current = next
    setPhase(next)
    return true
  }

  function later(action: FeedingAction, ms: number, after?: () => void) {
    timer.current = window.setTimeout(() => {
      timer.current = undefined
      if (change(action)) after?.()
    }, ms)
  }

  function focus(target: 'rice' | 'mouth' | 'spoon') {
    requestAnimationFrame(() => ({ rice: dish, mouth, spoon: pickup })[target].current?.focus())
  }

  function scoop(keyboard: boolean) {
    if (current.current !== 'empty') return
    rememberFlightStart()
    const food = riceRef.current?.getBoundingClientRect()
    if (food) {
      const { x, y } = position(food.left + food.width / 2, food.top + food.height * .65)
      scene.current?.style.setProperty('--rice-scoop-x', `${x}%`)
      scene.current?.style.setProperty('--rice-scoop-y', `${y}%`)
    }
    if (!change('scoop')) return
    playKitchenSound('scoop')
    later('scooped', window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420,
      () => {
        const point = scoopPointer.current
        scoopPointer.current = null
        if (keyboard) focus('mouth')
        else if (point) carryAt(point.x, point.y, true)
      })
  }

  function feed(keyboard: boolean) {
    if (current.current !== 'loaded') return
    rememberFlightStart()
    if (!change('feed')) return
    playKitchenSound('pickup')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    later('arrived', reduced ? 0 : 720, () => {
      playKitchenSound('bite')
      later('swallowed', reduced ? 600 : 1250, () => {
        callback.current(keyboard)
        if (keyboard && bites + 1 < biteGoal) focus('rice')
      })
    })
  }

  function position(clientX: number, clientY: number) {
    const bounds = scene.current!.getBoundingClientRect()
    return { x: (clientX - bounds.left) / bounds.width * 100, y: (clientY - bounds.top) / bounds.height * 100 }
  }

  function carryAt(clientX: number, clientY: number, checkContact = false) {
    if (!tool.current) return
    const bounds = tool.current.getBoundingClientRect()
    // Keep the handle under the pointer; the bowl is the feeding contact point.
    const bowl = { x: clientX - bounds.width * .56, y: clientY - bounds.height * .54 }
    const { x, y } = position(bowl.x, bowl.y)
    tool.current.style.setProperty('--rice-spoon-x', `${x}%`)
    tool.current.style.setProperty('--rice-spoon-y', `${y}%`)
    if (!checkContact) return
    if (current.current === 'empty' && nearTarget(bowl, riceRef.current, 5)) scoop(false)
    else if (current.current === 'loaded' && nearTarget(bowl, mouthArt.current, 4)) feed(false)
  }

  function rememberFlightStart() {
    if (!tool.current) return
    const bounds = tool.current.getBoundingClientRect()
    const { x, y } = position(bounds.left + bounds.width * .22, bounds.top + bounds.height * .26)
    scene.current?.style.setProperty('--rice-flight-x', `${x}%`)
    scene.current?.style.setProperty('--rice-flight-y', `${y}%`)
    tool.current.style.removeProperty('--rice-spoon-x')
    tool.current.style.removeProperty('--rice-spoon-y')
  }

  function pickUp(kind: 'spoon' | 'fork', keyboard: boolean, point?: { x: number; y: number }) {
    if (!change('pick-up')) return
    playKitchenSound('pickup')
    setUtensil(kind)
    if (keyboard) focus('rice')
    else {
      scene.current?.focus({ preventScroll: true })
      pickupPoint.current = point ?? null
    }
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current
    drag.current = null
    if (!active?.moved) return
    suppressClick.current = true
    if (current.current === 'scooping') scoopPointer.current = { x: event.clientX, y: event.clientY }
    else if (current.current === 'empty' || current.current === 'loaded') carryAt(event.clientX, event.clientY, true)
  }

  useLayoutEffect(() => {
    if (phase === 'empty' && pickupPoint.current) {
      carryAt(pickupPoint.current.x, pickupPoint.current.y)
      pickupPoint.current = null
    }
  }, [phase])

  return <div ref={scene} tabIndex={-1} className={ui('rice-feeding-scene')} data-phase={phase} data-active={active || undefined}
    style={{ '--fried-rice-serve-time': `${serveMs}ms` } as CSSProperties}
    onDragStart={event => event.preventDefault()}
    onKeyDown={event => {
      if (event.key === 'Escape' && change('put-back')) { event.preventDefault(); focus('spoon') }
    }}
    onClickCapture={event => {
      if (suppressClick.current && event.detail !== 0) {
        event.preventDefault()
        event.stopPropagation()
        suppressClick.current = false
      }
    }}
    onPointerDown={event => {
      suppressClick.current = false
      if (!active || done || event.button !== 0) return
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-utensil]') : null
      if (current.current === 'rest' && target) {
        pickUp(target.dataset.utensil as 'spoon' | 'fork', false, { x: event.clientX, y: event.clientY })
        suppressClick.current = true
      }
      if (current.current !== 'empty' && current.current !== 'loaded') return
      drag.current = { x: event.clientX, y: event.clientY, moved: false }
    }}
    onPointerMove={event => {
      if (current.current === 'scooping' && (drag.current?.moved || event.pointerType === 'mouse')) {
        scoopPointer.current = { x: event.clientX, y: event.clientY }
      }
      if (current.current !== 'empty' && current.current !== 'loaded') return
      if (drag.current) {
        if (Math.hypot(event.clientX - drag.current.x, event.clientY - drag.current.y) < 5) return
        if (!drag.current.moved) event.currentTarget.setPointerCapture(event.pointerId)
        drag.current.moved = true
      } else if (event.pointerType !== 'mouse') return
      carryAt(event.clientX, event.clientY, true)
    }} onPointerUp={release} onPointerLeave={() => {
      if (!drag.current?.moved) scoopPointer.current = null
    }} onPointerCancel={() => {
      scoopPointer.current = null
      drag.current = null
      tool.current?.style.removeProperty('--rice-spoon-x')
      tool.current?.style.removeProperty('--rice-spoon-y')
    }}>
    {active && <>
      <div className={ui('rice-eating-character')} role="img"
        aria-label={`Boy in his basketball outfit, ${mouthOpen ? 'opening his mouth' : chewingNow ? 'chewing his rice' : done ? 'resting after his meal' : 'ready to eat'}`}>
        <div className={ui('rice-eating-frame')}>
          <img draggable={false} src={jersey} className={ui('rice-eating-jersey')} alt="" />
          <img draggable={false} src={face} className={ui('rice-eating-face')} alt="" />
          <img draggable={false} src={brushFinishMouth} className={ui('rice-resting-mouth')} data-hidden={mouthOpen || chewingNow || undefined} alt="" />
          <img ref={mouthArt} draggable={false} src={open} className={ui('rice-mouth-pose')} data-shown={mouthOpen || undefined} alt="" />
          <img draggable={false} src={chewing} className={ui('rice-mouth-pose rice-chewing-pose')} data-shown={chewingNow || undefined} alt="" />
        </div>
      </div>
      <button ref={mouth} type="button" className={ui('rice-mouth-target')} disabled={phase !== 'loaded'}
        data-next={phase === 'loaded' || undefined} aria-label="Feed a spoonful to his mouth" onClick={event => feed(event.detail === 0)} />
    </>}
    <div className={ui('fried-rice-worktop pointer-events-none')} data-served="true" aria-busy={serving || undefined}>
      <div className={ui('fried-rice-work-items')} data-plate-at-side={!active || undefined}>
        <div className={ui('fried-rice-work-item')}>
          <img src={plate} alt={done ? 'Empty plate' : 'Serving plate'} draggable={false} className="block size-full" />
          {(serving || served) && <img draggable={false} ref={riceRef} src={rice}
            alt={done ? '' : 'Egg and carrot fried rice'} data-transferring={serving || undefined}
            className={ui('fried-rice-served fried-rice-rice-finish rice-meal-food')}
            style={{ '--rice-portion-scale': remaining > 0 ? .25 + remaining * .75 : 0, '--rice-portion-opacity': remaining > 0 ? 1 : 0 } as CSSProperties} />}
          {(onServe || (active && !done)) && <button ref={dish} type="button" className={ui('rice-meal-target')}
            disabled={active && phase !== 'empty'} data-next={!active || phase === 'empty' || undefined}
            aria-label={active ? 'Scoop a spoonful of fried rice' : 'Serve it up'}
            onClick={event => active ? scoop(event.detail === 0) : onServe?.(event.detail === 0)}>
            {active && phase === 'empty' && <span className={ui('rice-scoop-guide')}>{mealGuide}</span>}
          </button>}
          {active && <>
            {(phase === 'rest' || utensil !== 'fork' || done) && <button type="button" className={ui('rice-meal-fork')}
              data-utensil="fork" disabled={done || phase !== 'rest'} aria-label="Pick up the fork"
              onClick={event => pickUp('fork', event.detail === 0)}>
              <img draggable={false} src={fork} alt="" className="pointer-events-none block w-full" />
            </button>}
            {(phase === 'rest' || utensil !== 'spoon' || done) && <button ref={pickup} type="button" className={ui('rice-spoon-pickup')}
              data-utensil="spoon" disabled={done || phase !== 'rest'} data-next={!done && phase === 'rest' || undefined} aria-label="Pick up the spoon"
              onClick={event => pickUp('spoon', event.detail === 0)}>
              <img draggable={false} src={spoon} className="pointer-events-none block w-full" alt="" />
              {phase === 'rest' && !done && mealGuide}
            </button>}
          </>}
        </div>
      </div>
    </div>
    {phase !== 'rest' && !done && <span ref={tool} className={ui('rice-feeding-spoon')} data-busy={busy || undefined} aria-hidden="true">
      <img draggable={false} src={utensil === 'fork' ? fork : phase === 'loaded' || phase === 'feeding' ? spoonRice : spoon} className="block w-full" alt="" />
      {utensil === 'fork' && (phase === 'loaded' || phase === 'feeding') && <img draggable={false} src={rice} className={ui('rice-fork-bite')} alt="" />}
    </span>}
  </div>
}
