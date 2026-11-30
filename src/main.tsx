import { useEffect, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { InkFilters } from './ink-filters'
import { ui } from './ui-classes'
import washArt from '../assets/home/home-wash.webp'
import brushArt from '../assets/home/home-brush.webp'
import bedtimeArt from '../assets/home/home-dress.webp'
import hoopsArt from '../assets/home/home-basketball.webp'
import pantryArt from '../assets/home/home-pantry.webp'
import riceArt from '../assets/home/home-fried-rice.webp'
import './background-music'
import { audioVolume, setAudioVolume } from './audio-settings'

const games = [
  { name: 'Go, Grow, Glow!', href: '/go-grow-glow/', art: pantryArt, hint: 'Match foods to their trays.', paper: '#fff9e4' },
  { name: 'Fried Rice with Egg and Carrot', href: '/fried-rice/', art: riceArt, hint: 'Cook a plate of rice and share it.', paper: '#f8e8d3' },
  { name: 'Sunday Hoops', href: '/basketball/', art: hoopsArt, hint: 'Aim for the hoop and take a shot.', paper: '#fff3cc' },
  { name: 'Wash Up', href: '/wash-up/', art: washArt, hint: 'Wash, rinse, and dry.', paper: '#fff3cc' },
  { name: 'Brush Up', href: '/brush-teeth/', art: brushArt, hint: 'Brush away the food bits.', paper: '#fff9e4' },
  { name: 'Bedtime', href: '/dress-up/', art: bedtimeArt, hint: 'Find a cozy pair of pajamas.', paper: '#f8e8d3' },
]

function Home() {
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

  return <main>
    <InkFilters />
    <section id="games" className={ui('home-games')} aria-labelledby="games-title">
      <div className={ui('home-games-layout')}>
        <header className={ui('home-games-copy')}>
          <svg className={ui('home-games-stitching')} aria-hidden="true">
            <rect width="100%" height="100%" rx="17" />
          </svg>
          <h1 id="games-title" className={ui('home-games-heading ink-wiggle')}>Pick a game</h1>
          <p>Match foods, cook fried rice, shoot hoops, or get ready for bed with a bath, a brush, and cozy pajamas.</p>
          <p className={ui('home-games-hint')}>Scroll to see all six games. Pick any card to play.</p>
          <fieldset className="relative mt-1 grid w-full min-w-0 gap-1 border-t border-dashed border-[#a28469] pt-2 text-left">
            <legend className="pr-2 text-lg text-[#5b402e]">Volume</legend>
            {(['music', 'effects'] as const).map(channel => (
              <label key={channel} className="grid min-w-0 grid-cols-[1fr_auto] items-center gap-x-2 text-base text-[#5b402e]">
                <span>{channel === 'music' ? 'Background music' : 'Sound effects'}</span>
                <span aria-hidden="true">{levels[channel]}%</span>
                <input type="range" min="0" max="100" step="5" value={levels[channel]}
                  aria-label={channel === 'music' ? 'Background music' : 'Sound effects'}
                  aria-valuetext={levels[channel] + '%'}
                  className="col-span-2 h-11 w-full min-w-0 cursor-pointer accent-[#825738] focus-visible:outline-2 focus-visible:outline-offset-2"
                  onChange={event => setAudioVolume(channel, event.currentTarget.valueAsNumber)} />
              </label>
            ))}
          </fieldset>
        </header>
        <ul className={ui('home-game-stack')}>
          {games.map(({ name, href, art, hint, paper }, index) =>
            <li key={href} className={ui('home-game-card')} style={{
              '--game-paper': paper,
              '--game-stack-offset': `${index * 9}px`,
            } as CSSProperties}>
              <a href={href} className={ui('home-game-link')}>
                <img draggable={false} src={art} alt="" className={ui('home-game-art')} loading="lazy" decoding="async" />
                <div className={ui('home-game-info')}>
                  <h2>{name}</h2>
                  <p>{hint}</p>
                </div>
                <span className={ui('home-game-arrow')} aria-hidden="true">→</span>
              </a>
            </li>)}
        </ul>
      </div>
    </section>
  </main>
}

createRoot(document.getElementById('root')!).render(<Home />)
