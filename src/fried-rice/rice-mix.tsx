import type { CSSProperties } from 'react'
import { ui } from '../ui-classes'
import { EggScramble } from './egg-scramble'
import { riceMixStrokeGoal } from './recipe'
import { ricePourArt } from './rice-pour'
import { sweepFrameProgress } from './spatula-sweep'
import nudgedRice from '../../assets/fried-rice/food/rice-mix-nudged.webp'
import firstFold from '../../assets/fried-rice/food/rice-mix-first-fold.webp'
import loosenedRice from '../../assets/fried-rice/food/rice-mix-loosened.webp'
import partlyMixed from '../../assets/fried-rice/food/rice-mix-partly-folded.webp'
import distributedRice from '../../assets/fried-rice/food/rice-mix-distributed.webp'
import nearlyMixed from '../../assets/fried-rice/food/rice-mix-nearly-done.webp'
import friedRice from '../../assets/fried-rice/food/fried-rice.webp'

const stages = [
  { image: nudgedRice, label: 'Rice nudged across the egg and carrot', stroke: 2 },
  { image: firstFold, label: 'Rice starting to fold into the egg and carrot', stroke: 4 },
  { image: loosenedRice, label: 'Pale rice clumps breaking apart as the egg folds through', stroke: 6 },
  { image: partlyMixed, label: 'Rice, egg and carrot partly mixed', stroke: 8 },
  { image: distributedRice, label: 'Small pockets of pale rice remain', stroke: 10 },
  { image: nearlyMixed, label: 'Egg and carrot almost evenly mixed through the rice', stroke: 13 },
  { image: friedRice, label: 'Fried rice', stroke: riceMixStrokeGoal },
]

export const riceMixArt = stages.map(stage => stage.image)

export function RiceMix({ progress = 0, offset = 0, arriving = false }: {
  progress?: number
  offset?: number
  arriving?: boolean
}) {
  const blend = sweepFrameProgress(progress * riceMixStrokeGoal, stages)
  const stage = stages[blend.filter(amount => amount >= 0.5).length - 1]
  return <span role={arriving ? undefined : 'img'} aria-label={arriving ? undefined : stage?.label ?? 'Cooked rice on top of egg and carrot'}
    className={ui('fried-rice-mix-stage')} style={{
      '--fried-rice-mix-slide': `${offset * 10.5}%`, '--fried-rice-mix-turn': `${offset * 8}deg`,
    } as CSSProperties}>
    {blend[0] < 1 && <span className="absolute inset-0 isolate mix-blend-plus-lighter" style={{ opacity: 1 - blend[0] }}>
      <EggScramble progress={1} />
      <img draggable={false} src={ricePourArt.mound} className={ui('fried-rice-pan-plain-rice')} data-arriving={arriving || undefined} alt="" />
    </span>}
    {stages.map(({ image }, index) => <img draggable={false} key={image} src={image} alt=""
      className={ui(image === friedRice ? 'fried-rice-pan-rice fried-rice-rice-finish mix-blend-plus-lighter' : 'fried-rice-pan-rice mix-blend-plus-lighter')}
      style={{ opacity: blend[index] - (blend[index + 1] ?? 0) }} />)}
  </span>
}
