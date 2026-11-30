import type { CSSProperties } from 'react'
import { ui } from '../ui-classes'
import { supplies } from './recipe'

export type Seasoning = 'salt' | 'pepper'
export const seasoningMs = 1080

const shakerPose = { x: 0.43, y: 0.26, width: 0.115 }
const shakerStyle = {
  '--fried-rice-shaker-x': `${shakerPose.x * 100}%`,
  '--fried-rice-shaker-y': `${shakerPose.y * 100}%`,
  '--fried-rice-shaker-width': `${shakerPose.width * 100}%`,
  '--fried-rice-seasoning-time': `${seasoningMs}ms`,
} as CSSProperties

const grains = [
  { delay: 330, start: -1, x: -8, y: 21 },
  { delay: 350, start: 1, x: 1, y: 20 },
  { delay: 380, start: 0, x: -4, y: 27 },
  { delay: 445, start: 0, x: 7, y: 23 },
  { delay: 469, start: -1, x: -5, y: 23 },
  { delay: 491, start: 1, x: 2, y: 29 },
  { delay: 557, start: 0, x: -9, y: 24 },
  { delay: 579, start: 2, x: 4, y: 18 },
  { delay: 603, start: -1, x: -2, y: 29 },
  { delay: 632, start: 1, x: 5, y: 24 },
]

export function seasoningLaunch(held: DOMRect | undefined, pan: DOMRect | undefined): CSSProperties {
  if (!held || !pan?.width) return {}
  const heldWidth = Math.min(held.width, held.height * 0.65)
  return {
    '--fried-rice-shaker-from-x': `${held.left + held.width / 2 - (pan.left + pan.width * shakerPose.x)}px`,
    '--fried-rice-shaker-from-y': `${held.top + held.height / 2 - (pan.top + pan.height * shakerPose.y)}px`,
    '--fried-rice-shaker-from-scale': heldWidth / (pan.width * shakerPose.width),
  } as CSSProperties
}

export function SeasoningSprinkle({ item, launch }: { item: Seasoning; launch: CSSProperties }) {
  return <span className={ui('fried-rice-pouring group/seasoning')} data-seasoning={item}
    style={{ ...shakerStyle, ...launch }} aria-hidden="true">
    {grains.map(grain => <span key={grain.delay} className={ui('fried-rice-seasoning-fall')} style={{
      '--fried-rice-grain-delay': `${grain.delay}ms`,
      '--fried-rice-grain-start': `${grain.start}%`,
      '--fried-rice-grain-end-x': `${grain.x}%`,
      '--fried-rice-grain-end-y': `${grain.y}%`,
    } as CSSProperties}>
      <span className={ui('fried-rice-seasoning-grain')} />
    </span>)}
    <span className={ui('fried-rice-seasoning-shaker')}>
      <img draggable={false} src={supplies[item].image} className={ui('fried-rice-seasoning-shake')} alt="" />
    </span>
  </span>
}
