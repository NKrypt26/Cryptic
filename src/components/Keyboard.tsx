const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

interface Props {
  onKey: (key: string) => void;
  digits: boolean;
}

/** Shown on touch screens only; see `.keyboard` in index.css. */
const Keyboard = ({ onKey, digits }: Props) => (
  <div className="keyboard">
    {(digits ? ['1234567890', ...ROWS] : ROWS).map((row) => (
      <div className="key-row" key={row}>
        {[...row].map((letter) => (
          <button type="button" key={letter} onClick={() => onKey(letter)}>{letter}</button>
        ))}
        {row === ROWS[2] && (
          <button type="button" className="wide" aria-label="Delete" onClick={() => onKey('Backspace')}>⌫</button>
        )}
      </div>
    ))}
  </div>
);

export default Keyboard;
