import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { answerWords, enumeration, hasEnumeration, HintKind, HINT_KINDS, Puzzle } from '../utils/puzzle';
import { useCopy } from '../utils/useCopy';
import AnswerGrid from './AnswerGrid';
import ClueText from './ClueText';
import Keyboard from './Keyboard';
import ScratchPad, { Stroke } from './ScratchPad';

type Hint = HintKind | 'letter';

const EMOJI: Record<Hint, string> = { definition: '🔵', indicator: '🟣', fodder: '🟡', letter: '🟠' };

/** Takes focus off a button, so that Enter goes back to checking the answer. */
const releaseFocus = () => {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
};

interface Props {
  puzzle: Puzzle;
  /** Offered beside "share" once the clue is solved. */
  nextAction: ReactNode;
  /** Shown under a wrong answer. */
  wrongAction?: ReactNode;
  onSolved?: () => void;
  /** Set when the answer isn't known, only its shape: solvers judge themselves instead of checking. */
  onMissed?: () => void;
}

const Solver = ({ puzzle, nextAction, wrongAction, onSolved, onMissed }: Props) => {
  const { clue, answer, marks, letterHints } = puzzle;
  const words = useMemo(() => answerWords(answer), [answer]);
  const solution = useMemo(() => words.flatMap((word) => word.cells.map((cell) => cell.letter)), [words]);

  const [letters, setLetters] = useState<string[]>(() => solution.map(() => ''));
  const [selected, setSelected] = useState(0);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [hints, setHints] = useState<Hint[]>([]);
  const [panel, setPanel] = useState<'hints' | 'scratch' | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [wrongChecks, setWrongChecks] = useState(0);
  const [showWrong, setShowWrong] = useState(false);
  const [solved, setSolved] = useState(false);
  const [copied, copy] = useCopy();

  const kinds = HINT_KINDS.filter(({ kind }) => marks.some((mark) => mark.kind === kind));
  const totalHints = kinds.length + (letterHints ? solution.length : 0);
  const full = letters.every(Boolean);

  /** The nearest square in that direction which a hint hasn't filled, or null. */
  const nextOpen = useCallback(
    (from: number, step: 1 | -1, taken = revealed) => {
      let i = from + step;
      while (i >= 0 && i < solution.length && taken.has(i)) i += step;
      return i >= 0 && i < solution.length ? i : null;
    },
    [revealed, solution.length],
  );

  const finish = useCallback(() => {
    setSolved(true);
    setPanel(null);
    onSolved?.();
  }, [onSolved]);

  const check = useCallback(() => {
    if (solved || !full || onMissed) return;
    if (letters.every((letter, i) => letter === solution[i])) {
      finish();
    } else {
      setWrongChecks((n) => n + 1);
      setShowWrong(true);
    }
  }, [finish, full, letters, onMissed, solution, solved]);

  const press = useCallback(
    (key: string) => {
      if (solved) return;
      const put = (index: number, letter: string) => {
        setShowWrong(false);
        setLetters(letters.map((old, i) => (i === index ? letter : old)));
      };
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        setSelected(nextOpen(selected, key === 'ArrowLeft' ? -1 : 1) ?? selected);
      } else if (key === 'Backspace') {
        if (letters[selected] && !revealed.has(selected)) {
          put(selected, '');
        } else {
          const previous = nextOpen(selected, -1);
          if (previous !== null) {
            put(previous, '');
            setSelected(previous);
          }
        }
      } else if (/^[a-z0-9]$/i.test(key) && !revealed.has(selected)) {
        put(selected, key.toUpperCase());
        setSelected(nextOpen(selected, 1) ?? selected);
      }
    },
    [letters, nextOpen, revealed, selected, solved],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') {
        setPanel(null);
      } else if (e.key === 'Enter') {
        // Enter should still activate a focused button or link, other than a letter square.
        const control = e.target instanceof Element && e.target.closest('button, a');
        if (control && !control.classList.contains('cell')) return;
        e.preventDefault();
        check();
      } else {
        if (/^([a-z0-9]|Backspace)$/i.test(e.key)) releaseFocus();
        press(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [check, press]);

  const revealLetter = () => {
    const target = revealed.has(selected) ? solution.findIndex((_, i) => !revealed.has(i)) : selected;
    if (target < 0) return;
    const taken = new Set(revealed).add(target);
    setRevealed(taken);
    setLetters(letters.map((old, i) => (i === target ? solution[i] : old)));
    setSelected(nextOpen(target, 1, taken) ?? nextOpen(target, -1, taken) ?? target);
    setShowWrong(false);
    setHints([...hints, 'letter']);
  };

  const toggle = (name: 'hints' | 'scratch') => setPanel(panel === name ? null : name);

  const result =
    totalHints === 0 ? '' : hints.length === 0 ? ' with no hints' : ` with ${hints.length} hint${hints.length === 1 ? '' : 's'}`;
  const share = () =>
    copy(
      `“${clue}”${hasEnumeration(clue) ? '' : ` ${enumeration(answer)}`}\n` +
        `Solved${result} ${hints.length === 0 ? '🏆' : hints.map((hint) => EMOJI[hint]).join('')}\n` +
        window.location.href,
    );

  return (
    // A click with no detail came from the keyboard, where focus should stay put.
    <div className="solve" onClick={(e) => e.detail > 0 && releaseFocus()}>
      <h1 className="card clue">
        <ClueText clue={clue} marks={marks.filter((mark) => solved || hints.includes(mark.kind))} />
        {!hasEnumeration(clue) && <span className="count"> {enumeration(answer)}</span>}
      </h1>

      <AnswerGrid
        words={words}
        letters={letters}
        revealed={revealed}
        selected={solved ? null : selected}
        onSelect={setSelected}
        shakeKey={wrongChecks}
      />

      {totalHints > 0 && (
        <div className="dots" role="img" aria-label={`${hints.length} of ${totalHints} hints used`}>
          {Array.from({ length: totalHints }, (_, i) => (
            <span key={i} className={`dot ${hints[i] ?? ''} ${i === hints.length && !solved ? 'next' : ''}`} />
          ))}
        </div>
      )}

      <p className="status" role="status">
        {solved ? `Solved${result}!` : showWrong ? 'Not quite. Have another look.' : onMissed ? 'This one can’t be checked here. Compare with the video below.' : ''}
      </p>
      {showWrong && wrongAction}

      {solved ? (
        <>
          <div className="actions">
            <button type="button" className="pill primary" onClick={share}>{copied === true ? 'copied!' : 'share'}</button>
            {nextAction}
          </div>
          {copied === false && <p className="status">Couldn’t copy. Your browser may be blocking it.</p>}
          {kinds.length > 0 && (
            <ul className="legend">
              {kinds.map(({ kind, label }) => <li key={kind}><mark className={kind}>{label}</mark></li>)}
            </ul>
          )}
        </>
      ) : (
        <>
          <div className="actions">
            <button
              type="button"
              className="round"
              aria-label="Scratchpad"
              aria-expanded={panel === 'scratch'}
              onClick={() => toggle('scratch')}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M3 9c4-1 7-6 9-5s-6 8-4 9 7-6 9-5-6 8-4 9 4-4 6-3-1 4-3 5"
                  fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                />
              </svg>
            </button>
            {totalHints > 0 && (
              <button type="button" className="pill primary" aria-expanded={panel === 'hints'} onClick={() => toggle('hints')}>
                hints
              </button>
            )}
            {onMissed ? (
              <>
                <button type="button" className="pill primary" onClick={finish}>got it</button>
                <button type="button" className="pill" onClick={onMissed}>missed it</button>
              </>
            ) : (
              <button type="button" className="pill" disabled={!full} onClick={check}>check</button>
            )}
          </div>

          {panel === 'hints' && (
            <section className="panel" aria-label="Hints">
              {kinds.map(({ kind, label, help }) => (
                <button
                  type="button"
                  key={kind}
                  className={`hint ${kind}`}
                  disabled={hints.includes(kind)}
                  onClick={() => setHints([...hints, kind])}
                >
                  <strong>{hints.includes(kind) ? `${label} shown` : `show ${label}`}</strong>
                  <span>{help}</span>
                </button>
              ))}
              {letterHints && (
                <button type="button" className="hint letter" disabled={revealed.size === solution.length} onClick={revealLetter}>
                  <strong>reveal a letter</strong>
                  <span>Fills in the square you’re on</span>
                </button>
              )}
            </section>
          )}
          {panel === 'scratch' && <ScratchPad strokes={strokes} onChange={setStrokes} />}
          {panel === null && <Keyboard onKey={press} digits={/\d/.test(answer)} />}
        </>
      )}
    </div>
  );
};

export default Solver;
