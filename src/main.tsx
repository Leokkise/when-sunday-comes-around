import type { CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { InkFilters } from './ink-filters'
import { ui } from './ui-classes'
import washArt from '../assets/home/home-wash.webp'
import brushArt from '../assets/home/home-brush.webp'
import bedtimeArt from '../assets/home/home-dress.webp'
import hoopsArt from '../assets/home/home-basketball.webp'
import pantryArt from '../assets/home/home-pantry.webp'
import riceArt from '../assets/home/home-fried-rice.webp'

const games = [
  { name: 'Go, Grow, Glow!', href: '/go-grow-glow/', art: pantryArt, hint: 'Match foods to their trays.', paper: '#fff9e4' },
  { name: 'Egg & Carrot Fried Rice', href: '/fried-rice/', art: riceArt, hint: 'Cook a plate of rice and share it.', paper: '#f8e8d3' },
  { name: 'After-School Hoops', href: '/basketball/', art: hoopsArt, hint: 'Aim for the hoop and take a shot.', paper: '#fff3cc' },
  { name: 'Wash Up', href: '/wash-up/', art: washArt, hint: 'Wash, rinse, and dry.', paper: '#fff3cc' },
  { name: 'Brush Up', href: '/brush-teeth/', art: brushArt, hint: 'Brush away the food bits.', paper: '#fff9e4' },
  { name: 'Bedtime', href: '/dress-up/', art: bedtimeArt, hint: 'Find a cozy pair of pajamas.', paper: '#f8e8d3' },
]

function Home() {
  return <main>
    <InkFilters />
    <section id="games" className={ui('home-games')} aria-labelledby="games-title">
      <div className={ui('home-games-layout')}>
        <header className={ui('home-games-copy')}>
          <h1 id="games-title" className={ui('home-games-heading ink-wiggle')}>Pick a game</h1>
          <p className={ui('home-games-welcome')}>Welcome to When Sunday Comes Around! You can play the games in any order.</p>
          <dl className={ui('home-games-topics')}>
            <div><dt>Play with food</dt><dd>Match foods to their trays or make fried rice.</dd></div>
            <div><dt>Shoot hoops</dt><dd>Aim the basketball and try to score.</dd></div>
            <div><dt>Get ready for bed</dt><dd>Take a bath, brush your teeth, or pick pajamas.</dd></div>
          </dl>
          <p className={ui('home-games-hint')}><strong>Ready to play?</strong> Scroll to find a game. Tap its card to start.</p>
        </header>
        <ul className={ui('home-game-stack')}>
          {games.map(({ name, href, art, hint, paper }, index) =>
            <li key={href} className={ui('home-game-card')} style={{
              '--game-paper': paper,
              '--game-stack-offset': `${index * 9}px`,
            } as CSSProperties}>
              <a href={href} className={ui('home-game-link')}>
                <img src={art} alt="" className={ui('home-game-art')} loading="lazy" decoding="async" />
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
