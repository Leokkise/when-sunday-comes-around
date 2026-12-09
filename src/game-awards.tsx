import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { gameOrder, type Game } from './game-progress'
import apple from '../assets/pantry/food/apple.webp'
import rice from '../assets/fried-rice/food/fried-rice.webp'
import ball from '../assets/basketball/scene/ball-soft.webp'
import pajamas from '../assets/bedtime/previews/category-top.webp'
import certificateConfetti from '../assets/awards/certificate-confetti.webp'
import rosette from '../assets/awards/sunday-rosette.webp'
import { ui } from './ui-classes'
import { BedtimeQuilt } from './bedtime-transition'
import { playRetrySound } from './audio-settings'

const badges = {
  'go-grow-glow': { name: 'Go, Grow, Glow!', art: apple, color: '#e1e7c8' },
  'fried-rice': { name: 'Egg, Carrot & Rice', art: rice, color: '#f3d3a2' },
  basketball: { name: 'Sunday Hoops', art: ball, color: '#f1c7ae' },
  'wash-up': { name: 'Take a Bath', art: '/bath/shampoo-bubble-white.webp', color: '#d1e4df' },
  'brush-teeth': { name: 'Brush Teeth', art: '/brush/step-toothbrush.webp', color: '#edcfd3' },
  'dress-up': { name: 'Bedtime', art: pajamas, color: '#e5d6ec' },
} satisfies Record<Game, { name: string; art: string; color: string }>

function GameBadge({ game, earned = true }: { game: Game; earned?: boolean }) {
  const badge = badges[game]
  return <span aria-hidden="true" className={`relative inline-grid aspect-square w-full place-items-center rounded-[40%] border-[3px] border-[#fffaf0] bg-[var(--badge-paper)] shadow-[0_0_0_1px_#a0785b,1px_3px_0_#794e3930] before:pointer-events-none before:absolute before:inset-1 before:rounded-[37%] before:border before:border-dashed before:border-[#9a725e] ${earned ? '' : 'grayscale'}`}
    style={{ '--badge-paper': badge.color } as CSSProperties}>
    <img draggable={false} src={badge.art} alt="" loading="lazy" className="absolute inset-[12%] size-[76%] object-contain" />
  </span>
}

function AwardWarning({ title, message }: { title: string; message: string }) {
  return <div className={ui('award-warning')}>
    <span className={ui('home-warning-icon home-warning-motion size-8')}>
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M12 6v7m0 4h.01" />
      </svg>
    </span>
    <p><strong className="block font-bold">{title}</strong><span>{message}</span></p>
  </div>
}

export function GameAwards({ earned }: { earned: readonly Game[] }) {
  const complete = earned.length === gameOrder.length
  const [saving, setSaving] = useState<Game | 'certificate' | null>(null)
  const [badgeError, setBadgeError] = useState(false)
  const [notice, setNotice] = useState<{ title: string; message: string; attempt: number } | null>(null)
  const badgePicker = useRef<HTMLDialogElement>(null)
  const earnedBadges = gameOrder.filter(id => earned.includes(id))
  const [revealing, setRevealing] = useState(() =>
    new URLSearchParams(window.location.search).get('from') === 'bedtime'
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useLayoutEffect(() => {
    if (window.location.hash !== '#certificate') return
    const heading = document.getElementById('awards-title')
    document.getElementById('awards')?.scrollIntoView({ block: 'start' })
    heading?.focus({ preventScroll: true })
    const url = new URL(window.location.href)
    if (url.searchParams.get('from') === 'bedtime') {
      url.searchParams.delete('from')
      window.history.replaceState(window.history.state, '', url)
    }
    if (!revealing) return
    const timer = window.setTimeout(() => setRevealing(false), 660)
    return () => window.clearTimeout(timer)
  }, [revealing])

  function warn(title: string, message: string) {
    setNotice(previous => ({ title, message, attempt: (previous?.attempt ?? 0) + 1 }))
    playRetrySound()
  }

  async function saveAward(award: Game | 'certificate') {
    if (saving || (award === 'certificate' ? !complete : !earned.includes(award))) return
    setSaving(award)
    setBadgeError(false)
    try {
      const { downloadBadge, downloadCertificate } = await import('./award-download')
      if (award === 'certificate') await downloadCertificate(gameOrder.map(id => badges[id]))
      else await downloadBadge(badges[award])
    } catch {
      if (award === 'certificate') warn('Couldn’t save the certificate', 'Choose Download certificate to try again.')
      else {
        setBadgeError(true)
        playRetrySound()
      }
    } finally {
      setSaving(null)
    }
  }

  return <section id="awards" aria-labelledby="awards-title" className={ui('awards-section')}>
    {revealing && <div className={ui('night-transition certificate-reveal')} aria-hidden="true"><BedtimeQuilt /></div>}
    <div>
      <div className={ui('certificate-actions')}>
        <svg className={ui('certificate-actions-stitch')} aria-hidden="true">
          <rect x="1" y="1" rx="7" pathLength="1000" className="h-[calc(100%-2px)] w-[calc(100%-2px)]" />
        </svg>
        <div className="max-sm:flex max-sm:w-full max-sm:items-center max-sm:justify-between max-sm:gap-2">
          <h2 id="awards-title" tabIndex={-1} className={ui('ink-wiggle activity-heading-focus text-4xl leading-tight text-[#5b402e] max-sm:shrink-0 max-sm:whitespace-nowrap max-[390px]:text-[clamp(1.6rem,8vw,2.25rem)]')}>My awards</h2>
          <p className="mt-1 max-sm:mt-0 max-sm:text-right max-sm:leading-tight">{earned.length} of {gameOrder.length} badges earned</p>
        </div>
        <div className={ui('certificate-button-row')}>
          <button type="button" className={ui('home-secondary-action certificate-download-button disabled:opacity-60')} aria-haspopup={earned.length ? "dialog" : undefined}
            disabled={saving !== null} onClick={() => {
              if (!earned.length) {
                warn('No badges yet', 'Finish your first game, then come back to save your badge.')
                return
              }
              setNotice(null)
              setBadgeError(false)
              badgePicker.current?.showModal()
            }}><span className="sm:hidden">Save badge</span><span className="hidden sm:inline">Download badge</span></button>
          <button type="button" className={ui('home-primary-action certificate-download-button disabled:cursor-default disabled:opacity-60')}
            disabled={saving !== null} onClick={() => {
              if (!complete) {
                const remaining = gameOrder.length - earned.length
                warn('Certificate locked', `Finish ${remaining} more ${remaining === 1 ? 'game' : 'games'} to unlock your certificate.`)
                return
              }
              setNotice(null)
              void saveAward('certificate')
            }}>
            {saving === 'certificate' ? 'Preparing…' : <>
              <span className="sm:hidden">Save certificate</span>
              <span className="hidden sm:inline">Download certificate</span>
            </>}
          </button>
        </div>
        <div role="status" aria-atomic="true" className="basis-full empty:sr-only">
          {notice && <AwardWarning key={notice.attempt} title={notice.title} message={notice.message} />}
        </div>
      </div>
      <dialog ref={badgePicker} className={ui('badge-picker')} aria-labelledby="badge-picker-title">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id="badge-picker-title" className={ui('ink-wiggle text-[clamp(1.75rem,5vw,2.4rem)] leading-[1.05] text-[#3b241a]')}>Download a badge</h3>
            <p className="mt-2 text-base leading-snug text-[#4c3125] max-sm:mt-1">Choose a badge to save.</p>
          </div>
          <form method="dialog"><button type="submit" className={ui('home-secondary-action')}>Close</button></form>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-2.5 max-sm:mt-3 max-sm:gap-2 min-[520px]:grid-cols-3">
          {earnedBadges.map(id => <li key={id} className="min-w-0">
            <button type="button" className={ui('badge-download')} disabled={saving !== null}
              aria-label={`Download ${badges[id].name} badge as PNG`} onClick={() => void saveAward(id)}>
              <span className="block w-9 min-[420px]:w-12 sm:w-14"><GameBadge game={id} /></span>
              <span className={ui('ink-wiggle self-start text-balance')}>{badges[id].name}</span>
              <span className="self-end rounded-md bg-[#efdbc2] px-2 py-1 text-base leading-tight text-[#4c3125]">{saving === id ? 'Preparing…' : 'Save PNG'}</span>
            </button>
          </li>)}
        </ul>
        <div role="status" aria-atomic="true" className="mt-3 empty:sr-only">
          {badgeError && <AwardWarning title="Couldn’t save the badge" message="Choose the badge again to retry." />}
        </div>
      </dialog>
      <div className={ui('certificate-wrap')}>
        <article id="certificate" tabIndex={-1} className={ui('sunday-certificate')} aria-labelledby="certificate-title">
          <div className={ui('certificate-confetti top-0')} aria-hidden="true">
            <img src={certificateConfetti} className="absolute top-0 w-full" alt="" draggable={false} loading="lazy" decoding="async" />
          </div>
          <div className={ui('certificate-confetti bottom-0')} aria-hidden="true">
            <img src={certificateConfetti} className="absolute bottom-0 w-full" alt="" draggable={false} loading="lazy" decoding="async" />
          </div>
          <ul className={ui('certificate-stickers')} aria-label="Game badges">
            {gameOrder.map(id => {
              const won = earned.includes(id)
              return <li key={id} className={ui('certificate-sticker')}>
                <span role="img" aria-label={`${badges[id].name} badge, ${won ? 'earned' : 'not earned yet'}`} title={badges[id].name}>
                  <GameBadge game={id} earned={won} />
                </span>
              </li>
            })}
          </ul>
          <div className={ui('certificate-copy')}>
            <img src={rosette} className={ui('certificate-seal')} alt="" draggable={false} loading="lazy" decoding="async" />
            <p className="mt-2 text-[clamp(1rem,2vw,1.25rem)] text-[#5e3b2c]">When Sunday Comes Around</p>
            <h3 id="certificate-title" className="mt-1 text-balance text-[clamp(1.65rem,5.2vw,4.25rem)] leading-[1.02] text-[#45291e]">Little Sunday Star</h3>
            <p className={ui('certificate-ribbon')}>Certificate of completion</p>
            <p className="mx-auto mt-4 max-w-[33ch] text-balance text-[clamp(1.125rem,2.3vw,1.55rem)] leading-snug text-[#503122]">
              {complete ? 'You finished all six games and earned every badge. Well done, Sunday Star!' : 'Finish all six games to earn your certificate.'}
            </p>
          </div>
        </article>
      </div>
    </div>
  </section>
}
