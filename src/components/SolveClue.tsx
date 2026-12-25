import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { puzzleFromQuery } from '../utils/puzzle';
import Solver from './Solver';

const SolveClue = () => {
  const { search } = useLocation();
  const puzzle = useMemo(() => puzzleFromQuery(search), [search]);

  if (!puzzle) {
    return (
      <div className="card message">
        <h1>That link doesn’t hold a clue</h1>
        <p>Part of it may have been lost when it was copied. Ask for it again, or write a clue of your own.</p>
        <Link to="/" className="pill primary">write a clue</Link>
      </div>
    );
  }
  return <Solver key={search} puzzle={puzzle} nextAction={<Link to="/" className="pill">write a clue</Link>} />;
};

export default SolveClue;
