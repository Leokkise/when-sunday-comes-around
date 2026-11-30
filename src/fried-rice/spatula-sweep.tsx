import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { ui } from '../ui-classes'

const sweepStart = 0.28
const sweepEnd = 1 - sweepStart
const sweepLength = sweepEnd - sweepStart
const startTolerance = 0.06
export const spatulaGrip = { x: 0.69, y: 0.30 }
export const spatulaBlade = { x: 0.23, y: 0.76 }
type Motion = { blade: number; food: number; stroke: number }

function approach(value: number, target: number, elapsed: number, response: number) {
  return Math.abs(target - value) < 0.001 ? target : target + (value - target) * Math.exp(-elapsed / response)
}

export function sweepFrameProgress(stroke: number, stages: readonly { stroke: number }[]) {
  return stages.map((stage, index) => {
    const start = stages[index - 1]?.stroke ?? 0
    const amount = Math.max(0, Math.min(1, (stroke - start) / (stage.stroke - start)))
    return amount * amount * (3 - 2 * amount)
  })
}

export function SpatulaSweep({ spatula, restingSpatula, count, goal, doneLabel, previewDuringDrag, blendResponse = 55, renderFood, onSweep }: {
  spatula: string
  restingSpatula: RefObject<HTMLImageElement | null>
  count: number
  goal: number
  doneLabel: string
  previewDuringDrag?: boolean
  blendResponse?: number
  renderFood: (offset: number, progress: number) => ReactNode
  onSweep: (keyboard: boolean) => void
}) {
  const [settling, setSettling] = useState(false)
  const [motion, setMotion] = useState<Motion>(() => ({ blade: count % 2 === 0 ? sweepStart : sweepEnd, food: 0.5, stroke: count }))
  const rendered = useRef(motion)
  const destination = useRef(motion)
  const frame = useRef<number | undefined>(undefined)
  const previousFrame = useRef<number | undefined>(undefined)
  const reduceMotion = useRef(false)
  const lane = useRef<HTMLDivElement>(null)
  const fingerOffset = useRef(0)
  const started = useRef(false)
  const arrivingAtTip = useRef<(() => void) | null>(null)
  const lastPass = useRef(-1)
  const finishTimer = useRef<number | undefined>(undefined)
  const tool = useRef<HTMLSpanElement>(null)
  const sweptSpatula = useRef<HTMLImageElement>(null)
  const parkAnimation = useRef<Animation | null>(null)
  const rightward = count % 2 === 0
  const start = rightward ? sweepStart : sweepEnd
  const end = rightward ? sweepEnd : sweepStart
  const direction = rightward ? 'right' : 'left'
  const acrossPan = (motion.blade - sweepStart) / sweepLength
  const bladeDip = settling ? 0 : Math.sin(acrossPan * Math.PI) * 13
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncMotionPreference = () => { reduceMotion.current = query.matches }
    syncMotionPreference()
    query.addEventListener('change', syncMotionPreference)
    return () => {
      query.removeEventListener('change', syncMotionPreference)
      if (frame.current !== undefined) cancelAnimationFrame(frame.current)
      window.clearTimeout(finishTimer.current)
      parkAnimation.current?.cancel()
    }
  }, [])

  function animateMotion(now: number) {
    const elapsed = previousFrame.current === undefined ? 16 : Math.min(40, now - previousFrame.current)
    const target = destination.current
    const current = rendered.current
    const next = reduceMotion.current ? target : {
      blade: approach(current.blade, target.blade, elapsed, 16),
      food: approach(current.food, target.food, elapsed, 45),
      stroke: approach(current.stroke, target.stroke, elapsed, blendResponse),
    }
    rendered.current = next
    setMotion(next)
    if (next.blade === target.blade && next.food === target.food && next.stroke === target.stroke) {
      frame.current = undefined
      previousFrame.current = undefined
    } else {
      previousFrame.current = now
      frame.current = requestAnimationFrame(animateMotion)
    }
    if (arrivingAtTip.current !== null && next.blade === target.blade) {
      const finish = arrivingAtTip.current
      arrivingAtTip.current = null
      finish()
    }
  }

  function moveBlade(blade: number, stroke = destination.current.stroke, food = blade) {
    const target = destination.current
    if (target.blade === blade && target.stroke === stroke && target.food === food) return
    destination.current = { blade, food, stroke }
    if (frame.current === undefined) frame.current = requestAnimationFrame(animateMotion)
  }

  function putSpatulaDown(keyboard: boolean) {
    const from = sweptSpatula.current?.getBoundingClientRect()
    const to = restingSpatula.current?.getBoundingClientRect()
    if (!from || !to || !tool.current) return onSweep(keyboard)

    const x = to.left - from.left
    const y = to.top - from.top
    const lift = Math.min(30, from.height / 4)
    parkAnimation.current = tool.current.animate([
      { transform: 'translate(0, 0)' },
      { transform: `translate(${x / 2}px, ${y / 2 - lift}px)` },
      { transform: `translate(${x}px, ${y}px)` },
    ], { duration: 360, easing: 'ease-in-out', fill: 'forwards' })
    parkAnimation.current.onfinish = () => onSweep(keyboard)
  }

  function finishSweep(keyboard: boolean) {
    if (lastPass.current === count || finishTimer.current !== undefined) return
    lastPass.current = count
    started.current = !keyboard
    const finalStroke = count + 1 === goal
    moveBlade(end, count + 1, finalStroke ? 0.5 : end)
    if (!finalStroke || reduceMotion.current) {
      onSweep(keyboard)
    } else {
      setSettling(true)
      finishTimer.current = window.setTimeout(() => putSpatulaDown(keyboard), 220)
    }
  }

  function reachTip(keyboard: boolean) {
    if (arrivingAtTip.current !== null || lastPass.current === count || finishTimer.current !== undefined) return
    if (rendered.current.blade === end) return finishSweep(keyboard)
    arrivingAtTip.current = () => finishSweep(keyboard)
    moveBlade(end, count + 1)
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    if (finishTimer.current !== undefined || arrivingAtTip.current !== null || lastPass.current === count || !event.isPrimary) return
    const mouse = event.pointerType === 'mouse'
    if (!mouse && !event.currentTarget.hasPointerCapture(event.pointerId)) return
    const bounds = lane.current!.getBoundingClientRect()
    const gripOffset = (spatulaGrip.x - spatulaBlade.x) * sweptSpatula.current!.offsetWidth
    const x = (event.clientX - bounds.left - gripOffset - (mouse ? 0 : fingerOffset.current)) / bounds.width
    const blade = Math.max(sweepStart, Math.min(sweepEnd, x))
    const distance = Math.abs(blade - start)
    if (distance <= startTolerance) started.current = true
    if (started.current && blade === end) return reachTip(false)
    const stroke = previewDuringDrag && started.current
      ? Math.max(destination.current.stroke, count + distance / sweepLength)
      : destination.current.stroke
    moveBlade(blade, stroke)
  }

  return <>
    {renderFood(motion.food - 0.5, motion.stroke / goal)}
    <div ref={lane} className={ui('fried-rice-sweep-area')}
      style={{ '--fried-rice-sweep-x': `${motion.blade * 100}%`, '--fried-rice-sweep-y': `${bladeDip}%`,
        '--fried-rice-sweep-guide-inset': `${sweepStart * 100}%`,
        '--fried-rice-sweep-tilt': `${settling ? 0 : (motion.blade - 0.5) * 25}deg` } as CSSProperties}>
      <span className={ui('fried-rice-sweep-guide')} data-left={!rightward || undefined}
        data-settling={settling || undefined} aria-hidden="true">
        <span className={ui('fried-rice-sweep-guide-line')} />
      </span>
      <button type="button" className={ui('fried-rice-sweep-control')} data-next="true" aria-label="Sweep the spatula"
        aria-description={settling ? doneLabel : `Sweep ${direction}. Pass ${count + 1} of ${goal}.`}
        aria-disabled={settling || undefined} aria-keyshortcuts="ArrowLeft ArrowRight"
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0 || settling) return
          if (event.pointerType !== 'mouse') {
            const bounds = lane.current!.getBoundingClientRect()
            const gripOffset = (spatulaGrip.x - spatulaBlade.x) * sweptSpatula.current!.offsetWidth
            fingerOffset.current = event.clientX - (bounds.left + motion.blade * bounds.width + gripOffset)
          }
          event.currentTarget.setPointerCapture(event.pointerId)
          move(event)
        }}
        onPointerMove={move}
        onLostPointerCapture={event => {
          if (event.pointerType === 'mouse') return
          started.current = false
        }}
        onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
          event.preventDefault()
          if (!event.repeat && event.key === (rightward ? 'ArrowRight' : 'ArrowLeft')) reachTip(true)
        }}
        onClick={event => { if (event.detail === 0) reachTip(true) }} />
      <span ref={tool} className={ui('fried-rice-sweep-tool')}>
        <span className={ui('fried-rice-sweep-spatula')}>
          <img draggable={false} ref={sweptSpatula} src={spatula} className="block h-full w-auto max-w-none" alt="" />
        </span>
      </span>
    </div>
  </>
}
