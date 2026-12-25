import { Mark, segments } from '../utils/puzzle';

/** The clue with its highlights drawn in. */
const ClueText = ({ clue, marks }: { clue: string; marks: Mark[] }) => (
  <>
    {segments(clue, marks).map(({ text, kinds }, i) =>
      kinds.length > 0 ? (
        <mark key={i} className={kinds.join(' ')}>{text}</mark>
      ) : (
        <span key={i}>{text}</span>
      ),
    )}
  </>
);

export default ClueText;
