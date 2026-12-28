import { useCallback, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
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

const lastNumber = clues[clues.length - 1].number;

/** 1–100, 101–200 and so on. Numbers with no clue are left as gaps. */
const groups = Array.from({ length: Math.ceil(lastNumber / 100) }, (_, i) => {
  const first = i * 100 + 1;
  const last = Math.min((i + 1) * 100, lastNumber);
  const inGroup = clues.filter(({ number }) => number >= first && number <= last);
  const byNumber = new Map(inGroup.map((entry) => [entry.number, entry]));
  return { first, last, clues: inGroup, squares: Array.from({ length: last - first + 1 }, (_, n) => byNumber.get(first + n)) };
});

const Credit = () => (
  <p className="credit">
    Clues and videos by <a href="https://www.minutecryptic.com" target="_blank" rel="noreferrer">Minute Cryptic</a>,
    from their <a href="https://www.youtube.com/@MinuteCryptic" target="_blank" rel="noreferrer">YouTube channel</a>.
  </p>
);

export const PastClueList = () => {
  const [solved] = useSolvedClues();
  const navigate = useNavigate();
  // The chosen square lives in the history entry, so coming back from a clue returns to it.
  const chosen = (useLocation().state as { number?: number } | null)?.number;
  const choose = (number: number) => navigate('/past', { replace: true, state: { number } });

  const next = clues.find(({ number }) => !solved.has(number));
  const count = clues.filter(({ number }) => solved.has(number)).length;
  const [openAt] = useState(chosen ?? next?.number ?? 1);

  return (
    <div className="past">
      <h1 className="title">past clues</h1>
      <Credit />
      <div className="past-progress">
        <span>{count} of {clues.length} solved</span>
        {next && <Link to={`/past/${next.number}`} className="pill primary">{count > 0 ? 'continue' : 'start'}</Link>}
      </div>
      {groups.map(({ first, last, clues: inGroup, squares }) => {
        const shown =
          inGroup.find(({ number }) => number === chosen) ?? inGroup.find(({ number }) => !solved.has(number)) ?? inGroup[0];
        return (
          <details key={first} className="card past-group" open={openAt >= first && openAt <= last}>
            <summary>
              <span>{first}–{last}</span>
              <span className="group-count">
                {inGroup.filter(({ number }) => solved.has(number)).length} of {inGroup.length} solved
              </span>
            </summary>
            <div className="past-body">
              <div className="squares" role="group" aria-label={`Clues ${first} to ${last}`}>
                {squares.map((entry, i) =>
                  entry ? (
                    <button
                      key={entry.number}
                      type="button"
                      className={`square ${solved.has(entry.number) ? 'solved' : ''}`}
                      aria-label={`Clue ${entry.number}${solved.has(entry.number) ? ', solved' : ''}`}
                      aria-pressed={entry === shown}
                      onClick={() => choose(entry.number)}
                    >
                      {entry.number}
                    </button>
                  ) : (
                    <span key={first + i} />
                  ),
                )}
              </div>
              <div className="past-shown">
                <div aria-live="polite">
                  <h2>Clue {shown.number}{solved.has(shown.number) && ' ✓'}</h2>
                  <p>{shown.clue}</p>
                </div>
                <Link to={`/past/${shown.number}`} className="pill">{solved.has(shown.number) ? 'play again' : 'play'}</Link>
              </div>
            </div>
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
        <Link to="/past" state={{ number: entry.number }}>Clue {entry.number}{solved.has(entry.number) && ' ✓'}</Link>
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
