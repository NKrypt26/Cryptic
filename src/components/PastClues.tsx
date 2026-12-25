import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import data from '../data/pastClues.json';
import { blankAnswer } from '../utils/puzzle';
import { useSolvedClues } from '../utils/useSolvedClues';
import Solver from './Solver';

interface PastClueEntry {
  number: number;
  clue: string;
  /** Missing where the answer hasn't been worked out. */
  answer?: string;
  videoId: string;
}

const clues: PastClueEntry[] = data;

/** 1–100, 101–200 and so on. */
const groups = Array.from({ length: Math.ceil(clues[clues.length - 1].number / 100) }, (_, i) => ({
  first: i * 100 + 1,
  last: (i + 1) * 100,
  clues: clues.filter(({ number }) => Math.ceil(number / 100) === i + 1),
}));

const FILTER_KEY = 'cryptic-past-unsolved-only';

const loadFilter = () => {
  try {
    return localStorage.getItem(FILTER_KEY) === '1';
  } catch {
    return false;
  }
};

const Credit = () => (
  <p className="credit">
    Clues and videos by <a href="https://www.minutecryptic.com" target="_blank" rel="noreferrer">Minute Cryptic</a>,
    from their <a href="https://www.youtube.com/@MinuteCryptic" target="_blank" rel="noreferrer">YouTube channel</a>.
  </p>
);

export const PastClueList = () => {
  const [solved] = useSolvedClues();
  const [unsolvedOnly, setUnsolvedOnly] = useState(loadFilter);
  const next = clues.find(({ number }) => !solved.has(number));
  const count = clues.filter(({ number }) => solved.has(number)).length;
  const [openFirst] = useState(next?.number ?? 1);

  const filter = (on: boolean) => {
    setUnsolvedOnly(on);
    try {
      localStorage.setItem(FILTER_KEY, on ? '1' : '0');
    } catch {
      // Private browsing: the choice just lasts for this visit.
    }
  };

  return (
    <div className="past">
      <h1 className="title">past clues</h1>
      <Credit />
      <div className="past-progress">
        <span>{count} of {clues.length} solved</span>
        {next && <Link to={`/past/${next.number}`} className="pill primary">{count > 0 ? 'continue' : 'start'}</Link>}
      </div>
      <label className="toggle past-filter">
        <input type="checkbox" checked={unsolvedOnly} onChange={(e) => filter(e.target.checked)} />
        Unsolved only
      </label>
      {groups.map((group) => {
        const left = group.clues.filter(({ number }) => !solved.has(number));
        const shown = unsolvedOnly ? left : group.clues;
        return (
          <details key={group.first} className="card past-group" open={openFirst >= group.first && openFirst <= group.last}>
            <summary>
              <span>{group.first}–{group.last}</span>
              <span className="group-count">{group.clues.length - left.length} of {group.clues.length} solved</span>
            </summary>
            {shown.length === 0 && <p>All solved!</p>}
            <ol className="past-list">
              {shown.map(({ number, clue }) => (
                <li key={number}>
                  <Link to={`/past/${number}`}>
                    <span className="number">{number}</span>
                    <span>{clue}</span>
                    {solved.has(number) && <span className="tick" role="img" aria-label="Solved">✓</span>}
                  </Link>
                </li>
              ))}
            </ol>
          </details>
        );
      })}
    </div>
  );
};

export const PastClue = () => {
  const { number } = useParams();
  const navigate = useNavigate();
  const index = clues.findIndex((entry) => String(entry.number) === number);
  const entry = clues[index];
  const [solved, markSolved] = useSolvedClues();
  const onSolved = useCallback(() => markSolved(Number(number)), [markSolved, number]);
  const puzzle = useMemo(
    () => entry && { clue: entry.clue, answer: entry.answer ?? blankAnswer(entry.clue), marks: [], letterHints: false },
    [entry],
  );

  if (!entry) {
    return (
      <div className="card message">
        <h1>That clue isn’t here</h1>
        <Link to="/past" className="pill primary">past clues</Link>
      </div>
    );
  }

  const previous = clues[index - 1];
  const next = clues[index + 1];
  const nextPath = next ? `/past/${next.number}` : '/past';
  return (
    <>
      <nav className="past-nav" aria-label="Past clues">
        {previous ? <Link to={`/past/${previous.number}`}>← {previous.number}</Link> : <span />}
        <Link to="/past">Clue {entry.number}{solved.has(entry.number) && ' ✓'}</Link>
        {next ? <Link to={`/past/${next.number}`}>{next.number} →</Link> : <span />}
      </nav>
      <Solver
        key={entry.number}
        puzzle={puzzle}
        onSolved={onSolved}
        onMissed={entry.answer ? undefined : () => navigate(nextPath)}
        nextAction={<Link to={nextPath} className="pill">{next ? 'next clue' : 'all clues'}</Link>}
        // The answers were worked out from the clues, not supplied by Minute Cryptic, so the video has the last word.
        wrongAction={
          solved.has(entry.number) ? undefined : (
            <p className="dispute">
              Does the video agree with you?{' '}
              <button type="button" className="text-button" onClick={onSolved}>count it as solved</button>
            </p>
          )
        }
      />
      <section className="video" aria-label="Video">
        <p>The video gives away the answer.</p>
        <iframe
          key={entry.videoId}
          src={`https://www.youtube.com/embed/${entry.videoId}`}
          title={`Minute Cryptic explains clue ${entry.number}`}
          loading="lazy"
          allow="encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
        <Credit />
      </section>
    </>
  );
};
