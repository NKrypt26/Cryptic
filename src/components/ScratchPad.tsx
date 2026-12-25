import { PointerEvent, useEffect, useRef } from 'react';

export type Stroke = [x: number, y: number][];

interface Props {
  strokes: Stroke[];
  onChange: (strokes: Stroke[]) => void;
}

const path = (stroke: Stroke) =>
  // The zero-length line makes a single tap show up as a dot.
  `M${stroke[0]}L${stroke[0]}` + stroke.slice(1).map((point) => `L${point}`).join('');

const ScratchPad = ({ strokes, onChange }: Props) => {
  const live = useRef<Stroke | null>(null);
  const latest = useRef(strokes);
  useEffect(() => {
    latest.current = strokes;
  }, [strokes]);

  const draw = (e: PointerEvent<SVGSVGElement>) => {
    if (!live.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    live.current = [
      ...live.current,
      [Math.round(e.clientX - box.left), Math.round(e.clientY - box.top)],
    ];
    const next = live.current.length === 1 ? [...latest.current, live.current] : [...latest.current.slice(0, -1), live.current];
    latest.current = next;
    onChange(next);
  };

  return (
    <section className="panel scratch" aria-label="Scratchpad">
      <svg
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          live.current = [];
          draw(e);
        }}
        onPointerMove={(e) => e.isPrimary && draw(e)}
        onPointerUp={() => (live.current = null)}
        onPointerCancel={() => (live.current = null)}
      >
        {strokes.map((stroke, i) => <path key={i} d={path(stroke)} />)}
      </svg>
      {strokes.length === 0 && <p className="placeholder">Scribble your workings here</p>}
      <button type="button" className="text-button" disabled={strokes.length === 0} onClick={() => onChange([])}>
        clear
      </button>
    </section>
  );
};

export default ScratchPad;
