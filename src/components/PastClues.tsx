import { useCallback, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import clues from '../data/pastClues.json';
import { useSolvedClues } from '../utils/useSolvedClues';
import Solver from './Solver';

const Credit = () => (
  <p className="credit">
    Clues and videos by <a href="https://www.minutecryptic.com" target="_blank" rel="noreferrer">Minute Cryptic</a>,
    from their <a href="https://www.youtube.com/@MinuteCryptic" target="_blank" rel="noreferrer">YouTube channel</a>.
  </p>
);

export const PastClueList = () => {
  const [solved] = useSolvedClues();
  const next = clues.find(({ number }) => !solved.has(number));
  const count = clues.filter(({ number }) => solved.has(number)).length;

  return (
    <div className="past">
      <h1 className="title">past clues</h1>
      <Credit />
      <div className="past-progress">
        <span>{count} of {clues.length} solved</span>
        {next && <Link to={`/past/${next.number}`} className="pill primary">{count > 0 ? 'continue' : 'start'}</Link>}
      </div>
      <ol className="card past-list">
        {clues.map(({ number, clue }) => (
          <li key={number}>
            <Link to={`/past/${number}`}>
              <span className="number">{number}</span>
              <span>{clue}</span>
              {solved.has(number) && <span className="tick" role="img" aria-label="Solved">✓</span>}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
};

export const PastClue = () => {
  const { number } = useParams();
  const index = clues.findIndex((entry) => String(entry.number) === number);
  const entry = clues[index];
  const [solved, markSolved] = useSolvedClues();
  const onSolved = useCallback(() => markSolved(Number(number)), [markSolved, number]);
  const puzzle = useMemo(
    () => entry && { clue: entry.clue, answer: entry.answer, marks: [], letterHints: false },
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
        nextAction={<Link to={next ? `/past/${next.number}` : '/past'} className="pill">{next ? 'next clue' : 'all clues'}</Link>}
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
