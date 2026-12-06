import { loadRun } from '../lib/arcade';
import { go } from '../lib/router';
import { Logo } from './Home';

/** Solo: arcade (a random mix) or practice (any single category). */
export default function Solo() {
  const running = loadRun();
  const unfinished = running && running.results.some((r) => !r);
  return (
    <div className="screen">
      <Logo />
      <button className="back" onClick={() => go('/')}>
        ← Menu
      </button>
      <h2>Solo</h2>
      <div className="menu">
        <button className="menu-btn teal" onClick={() => go('/arcade')}>
          <span className="menu-emoji">🕹️</span>
          <span>
            <strong>Arcade</strong>
            <small>{unfinished ? 'Continue your game' : 'A random mix of games. Beat your best score!'}</small>
          </span>
        </button>
        <button className="menu-btn purple" onClick={() => go('/practice')}>
          <span className="menu-emoji">🎯</span>
          <span>
            <strong>Practice</strong>
            <small>Pick any single category and level</small>
          </span>
        </button>
      </div>
    </div>
  );
}
