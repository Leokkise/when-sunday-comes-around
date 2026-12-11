import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import './index.css'
import { InkFilters } from './ink-filters'
import { ui } from './ui-classes'
import { GameAwards } from './game-awards'
import { canPlayGame, gameEntryHref, gameOrder, hasBadge, type Game } from './game-progress'
import washArt from '../assets/home/home-wash.webp'
import brushArt from '../assets/home/home-brush.avif'
import bedtimeArt from '../assets/home/home-dress.avif'
import hoopsArt from '../assets/home/home-basketball.webp'
import pantryArt from '../assets/home/home-pantry.webp'
import riceArt from '../assets/home/home-fried-rice.webp'
import apple from '../assets/pantry/food/apple.webp'
import basketball from '../assets/basketball/scene/ball-soft.webp'
import face from '../assets/fried-rice/character/eating-face.webp'
import pajamas from '../assets/bedtime/previews/category-top.webp'
import './background-music'
import { audioVolume, playRetrySound, setAudioVolume } from './audio-settings'

const gameCards = [
  { name: 'Go, Grow, Glow!', id: 'go-grow-glow' as Game, href: '/go-grow-glow/', art: pantryArt, hint: 'Match foods to their trays.', paper: '#fff9e4' },
  { name: 'Fried Rice with Egg and Carrot', id: 'fried-rice' as Game, href: '/fried-rice/', art: riceArt, hint: 'Cook a plate of rice and share it.', paper: '#f8e8d3' },
  { name: 'Sunday Hoops', id: 'basketball' as Game, href: '/basketball/', art: hoopsArt, hint: 'Aim for the hoop and take a shot.', paper: '#fff3cc' },
  { name: 'Wash Up', id: 'wash-up' as Game, href: '/wash-up/', art: washArt, hint: 'Wash, rinse, and dry.', paper: '#fff3cc' },
  { name: 'Brush Up', id: 'brush-teeth' as Game, href: '/brush-teeth/', art: brushArt, hint: 'Brush away the food bits.', paper: '#fff9e4' },
  { name: 'Bedtime', id: 'dress-up' as Game, href: '/dress-up/', art: bedtimeArt, hint: 'Find a cozy pair of pajamas.', paper: '#f8e8d3' },
]

const games = gameOrder.map(id => gameCards.find(card => card.id === id)!)
const earnedBadges = () => games.map(game => game.id).filter(hasBadge)
const homeRoot = document.getElementById('root')!
const homeCover = document.getElementById('home-cover')

function showHome() {
  homeRoot.inert = false
  if (homeCover) {
    homeCover.inert = true
    homeCover.dataset.ready = 'true'
  }
}

function LockIcon({ className }: { className: string }) {
  return <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} aria-hidden="true">
    <rect x="4" y="8" width="12" height="9" rx="2" />
    <path d="M7 8V6a3 3 0 0 1 6 0v2" />
  </svg>
}

function Home() {
  useEffect(() => {
    if (!homeCover || !homeRoot.inert) return
    const illustrations = homeRoot.querySelectorAll<HTMLImageElement>('.home-hero-art img')
    // A stalled preview should never keep players out of the game list.
    const deadline = window.setTimeout(showHome, 2600)
    void Promise.allSettled([...Array.from(illustrations, image => image.decode()), document.fonts.load('400 16px Schoolbell')]).then(() => {
      window.clearTimeout(deadline)
      showHome()
    })
    return () => window.clearTimeout(deadline)
  }, [])
  const lockedDialog = useRef<HTMLDialogElement>(null)
  const [lockedGame, setLockedGame] = useState<string>()
  const introColumn = useRef<HTMLDivElement>(null)
  const introPanel = useRef<HTMLElement>(null)
  const lastCard = useRef<HTMLLIElement>(null)
  useLayoutEffect(() => {
    const hash = window.location.hash
    if (hash === '#games' || hash === '#awards') document.getElementById(hash.slice(1))?.scrollIntoView()

    const column = introColumn.current
    const panel = introPanel.current
    const card = lastCard.current
    if (!column || !panel || !card) return
    const align = () => {
      const offset = Math.max(0, card.offsetHeight - panel.offsetHeight)
      column.style.setProperty('--home-intro-end-offset', `${offset}px`)
    }
    const observer = new ResizeObserver(align)
    observer.observe(panel)
    observer.observe(card)
    align()
    return () => observer.disconnect()
  }, [])

  const [earned, setEarned] = useState(earnedBadges)
  useEffect(() => {
    const sync = () => setEarned(earnedBadges())
    window.addEventListener('pageshow', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('pageshow', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])
  const [levels, setLevels] = useState(() => ({ music: audioVolume('music'), effects: audioVolume('effects') }))
  useEffect(() => {
    const sync = () => setLevels({ music: audioVolume('music'), effects: audioVolume('effects') })
    window.addEventListener('pageshow', sync)
    window.addEventListener('sunday-volume-change', sync)
    return () => {
      window.removeEventListener('pageshow', sync)
      window.removeEventListener('sunday-volume-change', sync)
    }
  }, [])

  const next = games.find(game => !earned.includes(game.id) && canPlayGame(game.id, earned))
  return <main>
    <InkFilters />
    <section className={ui('home-hero')} aria-labelledby="home-title">
      <header className={ui('home-hero-brand')}>
        <img src="/favicon.png" alt="" width={30} height={30} />
        <span>When Sunday Comes Around</span>
      </header>
      <div className={ui('home-hero-content')}>
        <h1 id="home-title" className={ui('home-hero-title')}>Little games for<br />healthy habits.</h1>
        <p className={ui('home-hero-description')}>Sort food, shoot hoops, and get ready for bed.</p>
        <a href="#games" className={ui('home-hero-action')}>
          Explore the games
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 4v15m-6-6 6 6 6-6" />
          </svg>
        </a>
        <div className={ui('home-hero-art')} aria-hidden="true">
          <img src={apple} alt="" decoding="async" className="-rotate-12" />
          <img src={basketball} alt="" decoding="async" className="rotate-6" />
          <img src={face} alt="" decoding="async" className="-rotate-6" />
          <img src={pajamas} alt="" decoding="async" className="rotate-12" />
        </div>
      </div>
    </section>
    <section id="games" tabIndex={-1} className={ui('home-games print:hidden')} aria-labelledby="games-title">
      <div className={ui('home-games-layout')}>
        <div ref={introColumn} className={ui('home-intro-column')}>
        <header ref={introPanel} className={ui('home-games-copy')}>
          <div className="min-w-0">
            <h2 id="games-title" className={ui('home-games-heading ink-wiggle')}>Your Sunday games</h2>
            <p className="mt-2.5 text-lg leading-snug max-sm:mt-1.5 max-sm:text-base">Finish games to earn badges and unlock more.</p>
            <div className={ui('home-intro-actions')}>
              {next && <a href={next.href} className={ui('home-primary-action')}>{earned.length ? 'Continue playing' : 'Play Go, Grow, Glow!'}</a>}
              <a href="#awards" className={ui('home-secondary-action justify-between gap-3 max-sm:grow')}>
                <span>My awards</span><span className="text-sm tabular-nums">{earned.length} of {games.length}</span>
              </a>
            </div>
          </div>
          <div className="grid min-w-0 gap-4">
            <fieldset className={ui('home-sound-settings')}>
                <legend className="px-2 text-lg leading-tight text-[#5b402e]">
                  Sound settings
                </legend>
                {(['music', 'effects'] as const).map(channel => (
                  <label key={channel} className={ui('home-volume-control')}>
                    <span>{channel === 'music' ? 'Background music' : 'Sound effects'}</span>
                    <span aria-hidden="true" className="tabular-nums text-[#73523d]">{levels[channel]}%</span>
                    <input type="range" min="0" max="100" step="5" value={levels[channel]}
                      aria-label={channel === 'music' ? 'Background music' : 'Sound effects'}
                      aria-valuetext={levels[channel] + '%'}
                      className="col-span-2 h-10 w-full min-w-0 cursor-pointer accent-[#825738]"
                      onChange={event => setAudioVolume(channel, event.currentTarget.valueAsNumber)} />
                  </label>
                ))}
            </fieldset>
          </div>
        </header>
        </div>
        <ol className={ui('home-game-stack')} aria-label="Games in play order">
          {games.map(({ id, name, href, art, hint, paper }, index) => {
            const won = earned.includes(id)
            const open = canPlayGame(id, earned)
            const contents = <>
              <div className={ui('home-game-cap')}>
                <span className={ui('home-game-order')}>Game {index + 1} of {games.length}</span>
                {won && <span className={ui('home-game-status home-game-earned')}>
                  <span aria-hidden="true" className="size-2 rounded-full bg-[#efcd84]" />
                  Badge earned
                </span>}
                {!open && <span className={ui('home-game-status home-game-locked')}>
                  <LockIcon className="size-4" />
                  Locked
                </span>}
              </div>
              <img draggable={false} src={art} alt="" className={ui('home-game-art')} decoding="async" loading="lazy" />
              <div className={ui('home-game-info')}>
                <div className={ui('home-game-actions')}>
                  <div className="min-w-0 grow basis-48">
                    <h3 className={ui('ink-wiggle')}>{!open && id === 'fried-rice' ? 'Fried Rice' : name}</h3>
                    <p className="mt-1">{open ? hint : 'Finish the previous game to unlock.'}</p>
                  </div>
                  {open && <span className={ui('home-game-play')} aria-hidden="true">
                    <span className={ui('home-game-play-icon')} />
                    Play
                  </span>}
                </div>
              </div>
            </>
            return <li key={id} ref={index === games.length - 1 ? lastCard : undefined} className={ui('home-game-card')} data-open={open}
              style={{ '--game-paper': paper, '--game-stack-offset': `${index * 9}px` } as CSSProperties}>
              {open ? <a href={gameEntryHref(href, won)} className={ui('home-game-link')} aria-label={`Play ${name}${won ? ', badge earned' : ''}`}>{contents}</a> :
                <div className={ui('home-game-link')}>
                  {contents}
                  <button type="button" className={ui('home-locked-trigger')}
                    aria-label={`${name}, locked`} aria-haspopup="dialog" onClick={() => {
                      // Give the dialog its current name before the browser moves focus into it.
                      flushSync(() => setLockedGame(name))
                      lockedDialog.current?.showModal()
                      playRetrySound()
                    }} />
                </div>}
            </li>
          })}
        </ol>
      </div>
    </section>
    <dialog ref={lockedDialog} className={ui('home-lock-dialog')} aria-labelledby="locked-title" aria-describedby="locked-help">
      <header className={ui('home-lock-heading')}>
        <span className={ui('home-lock-icon')}><LockIcon className="size-6" /></span>
        <div className="min-w-0 self-center">
          <h2 id="locked-title" className="text-balance text-[clamp(1.55rem,5.5vw,2.1rem)] leading-[1.1]">{lockedGame} is locked</h2>
          <p id="locked-help" className="mt-2 text-base leading-snug text-[#644641] sm:text-lg">
            {next ? 'Finish the next game to keep unlocking games.' : 'Finish the earlier games to unlock this one.'}
          </p>
        </div>
        <form method="dialog" className="self-start">
          <button type="submit" aria-label="Close locked game message" className={ui('home-lock-close home-lock-focus')}>
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
              <path d="m7 7 10 10M17 7 7 17" />
            </svg>
          </button>
        </form>
      </header>
      {lockedGame && next && <div className={ui('home-lock-body')}>
        <a href={next.href} className={ui('home-lock-next home-lock-focus')} onClick={() => lockedDialog.current?.close()}>
          <img src={next.art} alt="" className={ui('home-lock-preview')} decoding="async" />
          <span className="min-w-0">Play {next.name}</span>
          <span className={ui('home-lock-arrow')} aria-hidden="true">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h13m-5-5 5 5-5 5" />
            </svg>
          </span>
        </a>
      </div>}
    </dialog>
    <GameAwards earned={earned} />
  </main>
}

if (window.location.hash) showHome()
createRoot(homeRoot).render(<Home />)
