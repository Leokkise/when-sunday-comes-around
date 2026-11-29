import type { CSSProperties } from 'react'
import { ui } from '../ui-classes'

const rowGap = 6
export const carrotCuts = [
  { axis: 'along', position: 52, from: 8, to: 98, offset: 0 },
  { axis: 'along', position: 27, from: 39, to: 97, offset: -rowGap / 2 },
  { axis: 'along', position: 76, from: 7, to: 97, offset: rowGap },
  { axis: 'across', position: 88, from: -18, to: 119 },
  { axis: 'across', position: 76, from: -14, to: 119 },
  { axis: 'across', position: 64, from: -8, to: 119 },
  { axis: 'across', position: 52, from: -2, to: 116 },
  { axis: 'across', position: 40, from: 4, to: 114 },
  { axis: 'across', position: 28, from: 10, to: 109 },
  { axis: 'across', position: 16, from: 18, to: 105 },
] as const

const carrotFrames = Array.from({ length: carrotCuts.length + 1 }, (_, taps) => {
  const cuts = carrotCuts.slice(0, taps)
  const edges = (axis: 'along' | 'across') =>
    [0, ...cuts.filter(cut => cut.axis === axis).map(cut => cut.position).sort((a, b) => a - b), 100]
  const rows = edges('along')
  const columns = edges('across')
  const latest = cuts.at(-1)

  return rows.slice(0, -1).flatMap((top, row) => {
    const shift = (row - (rows.length - 2) / 2) * rowGap
    // Start the newly split pieces at their positions from the previous frame.
    const openingOffset = latest?.axis === 'along' ? (top < latest.position ? rowGap / 2 : -rowGap / 2) : 0
    return columns.slice(0, -1).map((left, column) => ({
      clipPath: `inset(${top}% ${100 - columns[column + 1]}% ${100 - rows[row + 1]}% ${left}%)`,
      translate: `${(column - (columns.length - 2) / 2) * 0.9}% ${shift}%`,
      '--fried-rice-opening-offset': `${openingOffset}%`,
    }))
  })
})

export function CarrotPieces({ taps, cutting, splitting }: { taps: number; cutting?: boolean; splitting?: boolean }) {
  const cut = carrotCuts[taps]
  return <>
    {carrotFrames[taps]?.map((style, index) => <span key={index} className={ui('fried-rice-chop-segment')}
      data-splitting={splitting || undefined} style={style as CSSProperties} />)}
    {cutting && cut?.axis === 'along' && <span className={ui('fried-rice-carrot-mask')}
      style={{ translate: `0 ${cut.offset}%` }}>
      <span className={ui('fried-rice-carrot-seam')}
        style={{ left: `${cut.from}%`, top: `${cut.position}%`, width: `${cut.to - cut.from}%` }} />
    </span>}
  </>
}
