import { useEffect, useRef, useState } from 'react';
import {
  addMark, enumeration, hasEnumeration, HintKind, HINT_KINDS, Mark, moveMarks, normaliseAnswer, puzzleToQuery,
} from '../utils/puzzle';
import { useCopy } from '../utils/useCopy';
import ClueText from './ClueText';

const CreateClue = () => {
  const [clue, setClue] = useState('');
  const [answer, setAnswer] = useState('');
  const [marks, setMarks] = useState<Mark[]>([]);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [letterHints, setLetterHints] = useState(true);
  const [copied, copy] = useCopy();
  const input = useRef<HTMLTextAreaElement>(null);

  // React's onSelect misses some changes, such as those made by script; the native events don't.
  useEffect(() => {
    const track = () => {
      const el = input.current;
      if (el && document.activeElement === el) setSelection({ start: el.selectionStart, end: el.selectionEnd });
    };
    document.addEventListener('selectionchange', track);
    document.addEventListener('select', track);
    return () => {
      document.removeEventListener('selectionchange', track);
      document.removeEventListener('select', track);
    };
  }, []);

  const hasSelection = clue.slice(selection.start, selection.end).trim() !== '';
  const ready = clue.trim() !== '' && normaliseAnswer(answer) !== '';
  const url = ready
    ? `${window.location.origin}${import.meta.env.BASE_URL}solve?${puzzleToQuery({ clue, answer, marks, letterHints })}`
    : '';

  const editClue = (text: string) => {
    const next = text.replace(/\s*\n\s*/g, ' ');
    setMarks(moveMarks(clue, next, marks));
    setClue(next);
  };

  const markSelection = (kind: HintKind) => {
    setMarks(addMark(clue, marks, { kind, ...selection }));
    // Drop the selection so its own colour doesn't cover the new highlight.
    input.current?.setSelectionRange(selection.end, selection.end);
    setSelection({ start: selection.end, end: selection.end });
  };

  return (
    <div className="create">
      <h1 className="title">write a clue</h1>

      <div className="card">
        <label htmlFor="clue">Clue</label>
        <div className="editor">
          <div className="backdrop" aria-hidden="true">
            <ClueText clue={clue} marks={marks} />
            {/* Keeps the box one line tall when empty, and level with the textarea after a trailing space. */}
            {'\u200b'}
          </div>
          <textarea
            id="clue"
            ref={input}
            value={clue}
            placeholder="Present eaten by the reindeer"
            autoComplete="off"
            aria-describedby="mark-help"
            onChange={(e) => editClue(e.target.value)}
          />
        </div>

        <div className="markers" role="group" aria-label="Mark the selected words as">
          {HINT_KINDS.map(({ kind, label, help }) => (
            <button
              type="button"
              key={kind}
              className={`marker ${kind}`}
              title={help}
              disabled={!hasSelection}
              // Keeps the words selected in the clue while the button is pressed.
              onPointerDown={(e) => e.preventDefault()}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => markSelection(kind)}
            >
              {label}
            </button>
          ))}
        </div>
        <p id="mark-help" className="help">
          {hasSelection ? 'Now choose what those words are.' : 'Select words in your clue to mark them as hints.'}
        </p>

        {marks.length > 0 && (
          <ul className="marks" aria-label="Hints marked">
            {marks.map((mark) => {
              const text = clue.slice(mark.start, mark.end);
              return (
                <li key={`${mark.kind}-${mark.start}`} className={mark.kind}>
                  <span><b>{mark.kind}</b> {text}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${mark.kind}: ${text}`}
                    onClick={() => setMarks(marks.filter((other) => other !== mark))}
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="card">
        <label htmlFor="answer">
          Answer {!hasEnumeration(clue) && <span className="count">{enumeration(answer)}</span>}
        </label>
        <input
          id="answer"
          type="text"
          value={answer}
          placeholder="HERE"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          onChange={(e) => setAnswer(e.target.value)}
        />
        <label className="toggle">
          <input type="checkbox" checked={letterHints} onChange={(e) => setLetterHints(e.target.checked)} />
          <span>Let solvers reveal letters</span>
        </label>
      </div>

      <div className="actions">
        <button type="button" className="pill primary" disabled={!ready} onClick={() => copy(url)}>
          {copied === true ? 'copied!' : 'copy link'}
        </button>
        {ready ? (
          <a className="pill" href={url} target="_blank" rel="noreferrer">try it</a>
        ) : (
          <button type="button" className="pill" disabled>try it</button>
        )}
      </div>
      <p className="status" role="status">{copied === false ? 'Couldn’t copy automatically. Copy the link below.' : ''}</p>
      {ready && (
        <input className="link" readOnly value={url} aria-label="Link to your clue" onFocus={(e) => e.target.select()} />
      )}
    </div>
  );
};

export default CreateClue;
