import type { CSSProperties } from 'react'
import { ui } from '../ui-classes'
import fullBowl from '../../assets/pantry/food/rice.webp'
import emptyBowl from '../../assets/fried-rice/tools/empty-rice-bowl.webp'
import riceMound from '../../assets/fried-rice/food/plain-rice.webp'

export const ricePourArt = { bowl: emptyBowl, mound: riceMound }
export const ricePourMs = 1460

const bowlPose = { x: 0.43, y: 0.17, width: 0.32 }
const bowlStyle = {
  '--fried-rice-bowl-x': `${bowlPose.x * 100}%`,
  '--fried-rice-bowl-y': `${bowlPose.y * 100}%`,
  '--fried-rice-bowl-width': `${bowlPose.width * 100}%`,
} as CSSProperties
const clumps = [
  { delay: 492, x: -2, y: 30, width: 8, rotate: -19 },
  { delay: 551, x: -4, y: 40, width: 13, rotate: 16 },
  { delay: 613, x: 1, y: 38, width: 16, rotate: -8 },
  { delay: 676, x: -5, y: 36, width: 11, rotate: 20 },
  { delay: 750, x: 3, y: 42, width: 8, rotate: -22 },
  { delay: 814, x: -2, y: 37, width: 6, rotate: 34 },
]

export function riceBowlLaunch(held: DOMRect | undefined, pan: DOMRect | undefined): CSSProperties {
  if (!held || !pan || !pan.width) return {}
  const width = Math.min(held.width, held.height * 1.2)
  return {
    '--fried-rice-bowl-from-x': `${held.left + held.width / 2 - (pan.left + pan.width * bowlPose.x)}px`,
    '--fried-rice-bowl-from-y': `${held.top + held.height / 2 - (pan.top + pan.height * bowlPose.y)}px`,
    '--fried-rice-bowl-from-scale': width / (pan.width * bowlPose.width),
  } as CSSProperties
}

export function RicePour({ launch }: { launch: CSSProperties }) {
  return <span className={ui('fried-rice-pouring')} style={{ ...bowlStyle, ...launch }} aria-hidden="true">
    {clumps.map(clump => <span key={clump.delay} className={ui('fried-rice-rice-fall')} style={{
      '--fried-rice-rice-delay': `${clump.delay}ms`, '--fried-rice-rice-fall-x': `${clump.x}%`,
      '--fried-rice-rice-fall-y': `${clump.y}%`, '--fried-rice-rice-clump-width': `${clump.width}%`,
      '--fried-rice-rice-turn': `${clump.rotate}deg`,
    } as CSSProperties}>
      <img draggable={false} src={riceMound} className={ui('fried-rice-rice-clump')} alt="" />
    </span>)}
    <span className={ui('fried-rice-rice-bowl')}>
      <span className={ui('fried-rice-rice-bowl-tip')}>
        <img draggable={false} src={fullBowl} className={ui('fried-rice-rice-bowl-art')} alt="" />
        <img draggable={false} src={emptyBowl} className={ui('fried-rice-rice-bowl-art')} data-empty="true" alt="" />
      </span>
    </span>
  </span>
}
