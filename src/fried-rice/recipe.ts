import pan from '../../assets/fried-rice/tools/pan.webp'
import spatula from '../../assets/fried-rice/tools/spatula.webp'
import oil from '../../assets/fried-rice/tools/oil.webp'
import plate from '../../assets/fried-rice/tools/plate.webp'
import board from '../../assets/fried-rice/tools/cutting-board.webp'
import knife from '../../assets/fried-rice/tools/knife.webp'
import salt from '../../assets/fried-rice/tools/salt.webp'
import pepper from '../../assets/fried-rice/tools/pepper.webp'
import rice from '../../assets/pantry/food/rice.webp'
import eggs from '../../assets/pantry/food/eggs.webp'
import carrots from '../../assets/fried-rice/food/leafy-carrot.webp'
import milk from '../../assets/pantry/food/milk.webp'
import apples from '../../assets/pantry/food/apple.webp'
import broccoli from '../../assets/pantry/food/broccoli.webp'
import tomatoes from '../../assets/pantry/food/tomatoes.webp'
import corn from '../../assets/pantry/food/corn.webp'
import { carrotCuts } from './carrot-cuts'
import { biteGoal } from './feeding-state'

export const supplies = {
  pan: { label: 'Pan', image: pan },
  spatula: { label: 'Spatula', image: spatula },
  oil: { label: 'Cooking oil', image: oil },
  plate: { label: 'Plate', image: plate },
  board: { label: 'Cutting board', image: board },
  knife: { label: 'Knife', image: knife },
  salt: { label: 'Salt', image: salt },
  pepper: { label: 'Pepper', image: pepper },
  rice: { label: 'Cooked rice', image: rice },
  eggs: { label: 'Egg', image: eggs },
  carrots: { label: 'Carrot', image: carrots },
  milk: { label: 'Milk', image: milk },
  apples: { label: 'Apples', image: apples },
  broccoli: { label: 'Broccoli', image: broccoli },
  tomatoes: { label: 'Tomatoes', image: tomatoes },
  corn: { label: 'Corn', image: corn },
} as const

export type Supply = keyof typeof supplies

export const storage = {
  tools: { label: 'Kitchen cabinet on the left', shelves: [['board', 'knife'], ['pan', 'plate']] },
  dishes: { label: 'Kitchen cabinet on the right', shelves: [['oil', 'spatula'], ['salt', 'pepper']] },
  fridge: { label: 'Fridge', shelves: [['carrots', 'broccoli', 'tomatoes'], ['eggs', 'rice'], ['milk', 'apples', 'corn']] },
} as const satisfies Record<string, { label: string; shelves: readonly (readonly Supply[])[] }>

export type Storage = keyof typeof storage

export const scrambleStrokeGoal = 14
export const riceMixStrokeGoal = 16

export const recipe = [
  { title: 'Get the cutting board', area: 'tools', item: 'board' },
  { title: 'Get the knife', area: 'tools', item: 'knife' },
  { title: 'Get the carrot', area: 'fridge', item: 'carrots' },
  { title: 'Cut the carrot', action: 'chop', taps: carrotCuts.length, instruction: 'Pick up the knife. Then tap near the line to cut.' },
  { title: 'Get the pan', area: 'tools', item: 'pan' },
  { title: 'Get the cooking oil', area: 'dishes', item: 'oil' },
  { title: 'Add a little oil', instruction: 'Tap the pan to add the oil.', action: 'oil' },
  { title: 'Warm the oil', instruction: 'Tap the knob to turn on the cooker.', action: 'heat' },
  { title: 'Add the carrot', instruction: 'Pick up the carrot pieces.', action: 'carrots' },
  { title: 'Get the spatula', area: 'dishes', item: 'spatula' },
  { title: 'Stir the carrot', action: 'soften', taps: 12 },
  { title: 'Get an egg', area: 'fridge', item: 'eggs' },
  { title: 'Crack the egg', instruction: 'Tap the pan to crack the egg into it.', action: 'egg' },
  { title: 'Stir the egg', action: 'scramble', taps: scrambleStrokeGoal, instruction: 'Pick up the spatula beside the pan.' },
  { title: 'Get the cooked rice', area: 'fridge', item: 'rice' },
  { title: 'Add the rice', instruction: 'Tap the pan to add the rice.', action: 'rice' },
  { title: 'Get the salt', area: 'dishes', item: 'salt' },
  { title: 'Add a little salt', instruction: 'Tap the pan to add salt.', action: 'salt' },
  { title: 'Get the pepper', area: 'dishes', item: 'pepper' },
  { title: 'Add a little pepper', instruction: 'Tap the pan to add pepper.', action: 'pepper' },
  { title: 'Mix the fried rice', action: 'mix', taps: riceMixStrokeGoal, instruction: 'Pick up the spatula beside the pan.' },
  { title: 'Get a plate', area: 'tools', item: 'plate' },
  { title: 'Put the rice on the plate', instruction: 'Tap the plate to serve the rice.', action: 'serve' },
  { title: 'Fried rice is ready!', action: 'feed', taps: biteGoal, instruction: 'Pick up the spoon from the plate to feed him.' },
] as const satisfies readonly ({ title: string } & (
  { area: Storage; item: Supply } | ({ action: string; instruction?: string } & ({ taps: number } | { instruction: string }))
))[]

export type CookingAction = Extract<typeof recipe[number], { action: string }>['action']

export function stepKey(step: (typeof recipe)[number] | undefined) {
  if (!step) return 'finished'
  return 'item' in step ? `get:${step.item}` : `cook:${step.action}`
}
