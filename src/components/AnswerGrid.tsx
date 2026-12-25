import { CSSProperties } from 'react';
import { AnswerWord } from '../utils/puzzle';

interface Props {
  words: AnswerWord[];
  letters: string[];
  revealed: Set<number>;
  selected: number | null;
  onSelect: (index: number) => void;
  /** Changes on every wrong check, to replay the shake. */
  shakeKey: number;
}

const AnswerGrid = ({ words, letters, revealed, selected, onSelect, shakeKey }: Props) => {
  const longest = Math.max(...words.map((word) => word.cells.length));
  return (
    <div
      key={shakeKey}
      className={`grid ${shakeKey > 0 ? 'shake' : ''}`}
      style={{ '--longest': longest } as CSSProperties}
      role="group"
      aria-label="Answer"
    >
      {words.map((word, w) => (
        <div className="word-wrap" key={w}>
          <div className="word">
            {word.cells.map(({ index }) => (
              <button
                key={index}
                type="button"
                className={`cell ${index === selected ? 'selected' : ''} ${revealed.has(index) ? 'revealed' : ''}`}
                aria-label={`Letter ${index + 1}: ${letters[index] || 'empty'}${revealed.has(index) ? ', from a hint' : ''}`}
                aria-current={index === selected}
                disabled={selected === null || revealed.has(index)}
                onClick={() => onSelect(index)}
              >
                {letters[index]}
              </button>
            ))}
          </div>
          {word.hyphenAfter && <span className="hyphen" aria-hidden="true" />}
        </div>
      ))}
    </div>
  );
};

export default AnswerGrid;
