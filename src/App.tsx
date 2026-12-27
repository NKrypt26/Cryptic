import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import CreateClue from './components/CreateClue';
import SolveClue from './components/SolveClue';

// The clue list is large, so it only loads for people who open that section.
const PastClue = lazy(() => import('./components/PastClues').then((m) => ({ default: m.PastClue })));
const PastClueList = lazy(() => import('./components/PastClues').then((m) => ({ default: m.PastClueList })));

const THEME_KEY = 'cryptic-theme';

const savedTheme = () => {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(savedTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Private browsing: the choice just lasts for this visit.
    }
  }, [theme]);

  return (
    <>
      <header className="header">
        <Link to="/" className="wordmark">NKryptic</Link>
        <nav><Link to="/past">past clues</Link></nav>
        <button
          type="button"
          className="round small"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2.5" />
            <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
          </svg>
        </button>
      </header>
      <main>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<CreateClue />} />
            <Route path="/create" element={<CreateClue />} />
            <Route path="/solve" element={<SolveClue />} />
            <Route path="/past" element={<PastClueList />} />
            <Route path="/past/:number" element={<PastClue />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </>
  );
}

export default App;
