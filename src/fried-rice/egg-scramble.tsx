import type { CSSProperties } from 'react'
import { ui } from '../ui-classes'
import { DicedCarrot } from './diced-carrot'
import { scrambleStrokeGoal } from './recipe'
import { sweepFrameProgress } from './spatula-sweep'
import crackedEgg from '../../assets/fried-rice/food/egg-in-pan.webp'
import nudgedEgg from '../../assets/fried-rice/food/egg-in-pan-nudged.webp'
import firstStir from '../../assets/fried-rice/food/egg-carrot-first-stir.webp'
import brokenEgg from '../../assets/fried-rice/food/egg-carrot-broken-yolk.webp'
import eggSettingAtEdges from '../../assets/fried-rice/food/egg-carrot-setting-edges.webp'
import eggRibbons from '../../assets/fried-rice/food/egg-carrot-wet-ribbons.webp'
import eggFolds from '../../assets/fried-rice/food/egg-carrot-soft-folds.webp'
import eggCurds from '../../assets/fried-rice/food/egg-carrot-tender-curds.webp'
import cookedEgg from '../../assets/fried-rice/food/egg-carrot-scrambled.webp'

const stages = [
  { image: nudgedEgg, label: 'Yolk beginning to give as the spatula nudges it', stroke: 0.35 },
  { image: firstStir, label: 'Yolk just beginning to break beside the carrot', stroke: 0.8 },
  { image: brokenEgg, label: 'Broken yolk spreading through the carrot', stroke: 1.6 },
  { image: eggSettingAtEdges, label: 'Egg beginning to set at the edges', stroke: 4.5 },
  { image: eggRibbons, label: 'Soft ribbons forming in the runny egg', stroke: 7.5 },
  { image: eggFolds, label: 'Soft egg folds mixing with carrot', stroke: 9 },
  { image: eggCurds, label: 'Tender curds breaking into smaller pieces', stroke: 11 },
  { image: cookedEgg, label: 'Scrambled egg mixed with carrot', stroke: scrambleStrokeGoal },
]
const mixtureStages = stages.slice(1)

export const eggScrambleArt = { cracked: crackedEgg, cooked: cookedEgg, sequence: [crackedEgg, ...stages.map(stage => stage.image)] }

export function EggScramble({ progress, offset = 0, stirring = false }: {
  progress: number
  offset?: number
  stirring?: boolean
}) {
  const stroke = progress * scrambleStrokeGoal
  const blend = sweepFrameProgress(stroke, stages)
  const stage = stages[blend.filter(amount => amount >= 0.5).length - 1]
  const showEarlierFrames = progress < 1 || stirring
  const looseness = 1 - progress
  const spread = Math.abs(offset) * looseness * 0.11
  const cookedTone = Math.max(0, Math.min(1, (stroke - 1) / (scrambleStrokeGoal - 1)))

  return <span role="img" aria-label={stage?.label ?? 'Cracked egg and carrot in the pan'} className={ui('fried-rice-egg-stages')}
    style={{ '--fried-rice-egg-slide': `${offset * (6 + 3.5 * looseness)}%`,
      '--fried-rice-egg-turn': `${offset * 9}deg`, '--fried-rice-egg-scale': `${1 + spread} ${1 - spread * 0.55}`,
      '--fried-rice-egg-brightness': 1 - cookedTone * 0.08,
      '--fried-rice-egg-saturation': 1 + cookedTone * 0.12,
      '--fried-rice-egg-contrast': 1 + cookedTone * 0.04 } as CSSProperties}>
    {showEarlierFrames && <span className="absolute inset-0 mix-blend-plus-lighter" style={{ opacity: 1 - blend[1] }}>
      <DicedCarrot className="fried-rice-pan-carrot" doneness={1} />
      <span className="absolute inset-0 isolate">
        <img draggable={false} src={crackedEgg} className={ui('fried-rice-pan-egg mix-blend-plus-lighter')} style={{ opacity: 1 - blend[0] }} alt="" />
        <img draggable={false} src={nudgedEgg} className={ui('fried-rice-pan-egg mix-blend-plus-lighter')} style={{ opacity: blend[0] }} alt="" />
      </span>
    </span>}
    {mixtureStages.map(({ image }, index) => (showEarlierFrames || image === cookedEgg) &&
      <img draggable={false} key={image} src={image} alt="" className={ui('fried-rice-egg-mixture mix-blend-plus-lighter')}
        style={{ opacity: blend[index + 1] - (blend[index + 2] ?? 0) }} />)}
  </span>
}
