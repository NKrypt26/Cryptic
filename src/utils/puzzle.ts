export type HintKind = 'definition' | 'indicator' | 'fodder';

/** A highlighted stretch of the clue: characters [start, end). */
export interface Mark {
  kind: HintKind;
  start: number;
  end: number;
}

export interface Puzzle {
  clue: string;
  answer: string;
  marks: Mark[];
  letterHints: boolean;
}

export const HINT_KINDS: { kind: HintKind; label: string; help: string }[] = [
  { kind: 'definition', label: 'definition', help: 'The part that straightforwardly means the answer' },
  { kind: 'indicator', label: 'indicator', help: 'Words that tell you which wordplay to use' },
  { kind: 'fodder', label: 'fodder', help: 'Words or letters the wordplay acts on' },
];

// ---------------------------------------------------------------- answers

export interface Cell {
  letter: string;
  /** Position among all the letters of the answer, ignoring spaces and punctuation. */
  index: number;
}

export interface AnswerWord {
  cells: Cell[];
  /** True when a hyphen, rather than a space, joins this word to the next. */
  hyphenAfter: boolean;
}

/** Uppercase, without accents or punctuation other than single spaces and hyphens. */
export const normaliseAnswer = (raw: string): string =>
  raw
    .normalize('NFD')
    .replace(/[\u2010-\u2015]/g, '-')
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, '')
    .replace(/\s*-[\s-]*/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[\s-]+|[\s-]+$/g, '');

export const answerWords = (answer: string): AnswerWord[] => {
  let index = 0;
  return (normaliseAnswer(answer).match(/[A-Z0-9]+[ -]?/g) ?? []).map((part) => ({
    cells: [...part.replace(/[ -]/g, '')].map((letter) => ({ letter, index: index++ })),
    hyphenAfter: part.endsWith('-'),
  }));
};

/** Letter counts as printed after a clue, e.g. "(3,2-4)". */
export const enumeration = (answer: string): string => {
  const words = answerWords(answer);
  if (words.length === 0) return '';
  const counts = words.map(
    (word, i) => word.cells.length + (i === words.length - 1 ? '' : word.hyphenAfter ? '-' : ','),
  );
  return `(${counts.join('')})`;
};

/** Whether the setter already typed the letter counts at the end of the clue. */
export const hasEnumeration = (clue: string): boolean => /\(\d+(\s*[,-]\s*\d+)*\)\s*$/.test(clue);

/** Stands in for an answer nobody has supplied: the right shape, from the letter counts after the clue. */
export const blankAnswer = (clue: string): string =>
  (clue.match(/\(([\d\s,-]+)\)\s*$/)?.[1] ?? '')
    .replace(/\d+/g, (count) => 'X'.repeat(Number(count)))
    .replace(/\s*,\s*/g, ' ');

// ------------------------------------------------------------------ marks

const sortMarks = (marks: Mark[]) => [...marks].sort((a, b) => a.start - b.start || a.end - b.end);

/**
 * Marks the selected stretch of the clue. Overlapping marks of the same kind merge. Indicator and
 * fodder replace each other, but either can sit under a definition, as &lit clues need.
 */
export const addMark = (clue: string, marks: Mark[], added: Mark): Mark[] => {
  let { start, end } = added;
  while (start < end && /\s/.test(clue[start])) start++;
  while (end > start && /\s/.test(clue[end - 1])) end--;
  if (start === end) return marks;

  const kept: Mark[] = [];
  for (const mark of marks) {
    if (mark.end <= start || mark.start >= end) {
      kept.push(mark);
    } else if (mark.kind === added.kind) {
      start = Math.min(start, mark.start);
      end = Math.max(end, mark.end);
    } else if (mark.kind === 'definition' || added.kind === 'definition') {
      kept.push(mark);
    } else {
      const before = trimMark(clue, { ...mark, end: start });
      const after = trimMark(clue, { ...mark, start: end });
      if (before) kept.push(before);
      if (after) kept.push(after);
    }
  }
  return sortMarks([...kept, { kind: added.kind, start, end }]);
};

const trimMark = (clue: string, mark: Mark): Mark | null => {
  let { start, end } = mark;
  while (start < end && /\s/.test(clue[start])) start++;
  while (end > start && /\s/.test(clue[end - 1])) end--;
  return start < end ? { ...mark, start, end } : null;
};

/** Keeps marks attached to their words when the clue text is edited. */
export const moveMarks = (before: string, after: string, marks: Mark[]): Mark[] => {
  const shortest = Math.min(before.length, after.length);
  let prefix = 0;
  while (prefix < shortest && before[prefix] === after[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < shortest - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  ) {
    suffix++;
  }
  const editEnd = before.length - suffix;
  const newEditEnd = after.length - suffix;
  const delta = after.length - before.length;

  return marks
    .map((mark) => ({
      ...mark,
      start: mark.start >= editEnd ? mark.start + delta : mark.start <= prefix ? mark.start : newEditEnd,
      end: mark.end <= prefix ? mark.end : mark.end >= editEnd ? mark.end + delta : prefix,
    }))
    .filter((mark) => mark.start < mark.end);
};

export interface Segment {
  text: string;
  kinds: HintKind[];
}

/** Splits the clue wherever a highlight starts or ends. */
export const segments = (clue: string, marks: Mark[]): Segment[] => {
  const edges = new Set([0, clue.length]);
  marks.forEach(({ start, end }) => edges.add(start).add(end));
  const sorted = [...edges].sort((a, b) => a - b);
  return sorted.slice(1).map((end, i) => ({
    text: clue.slice(sorted[i], end),
    kinds: HINT_KINDS.map(({ kind }) => kind).filter((kind) =>
      marks.some((mark) => mark.kind === kind && mark.start <= sorted[i] && mark.end >= end),
    ),
  }));
};

// ------------------------------------------------------------ share links

// Shifting characters only stops the answer being readable at a glance in the link.
const obscure = (text: string) =>
  btoa([...text].map((c) => String.fromCharCode(c.charCodeAt(0) + 1)).join(''));

const reveal = (text: string) =>
  [...atob(text.replace(/ /g, '+'))].map((c) => String.fromCharCode(c.charCodeAt(0) - 1)).join('');

// `p` and `i` date from the first version of the site. Links already shared must keep working.
const MARK_PARAMS: Record<HintKind, string> = { definition: 'p', indicator: 'i', fodder: 'f' };

export const puzzleToQuery = ({ clue, answer, marks, letterHints }: Puzzle): string => {
  const params = [`clue=${encodeURIComponent(clue)}`, `a=${encodeURIComponent(obscure(normaliseAnswer(answer)))}`];
  for (const { kind } of HINT_KINDS) {
    const positions = marks.filter((mark) => mark.kind === kind).flatMap(({ start, end }) => [start, end]);
    if (positions.length > 0) {
      params.push(`${MARK_PARAMS[kind]}=${encodeURIComponent(obscure(positions.join(',')))}`);
    }
  }
  if (letterHints) params.push('h=1');
  return params.join('&');
};

/** Returns null when the link does not hold a playable puzzle. */
export const puzzleFromQuery = (query: string): Puzzle | null => {
  const params = new URLSearchParams(query);
  const clue = params.get('clue') ?? '';
  try {
    const answer = normaliseAnswer(reveal(params.get('a') ?? ''));
    if (!clue.trim() || !answer) return null;

    const marks = HINT_KINDS.flatMap(({ kind }) => {
      const encoded = params.get(MARK_PARAMS[kind]);
      if (!encoded) return [];
      const positions = reveal(encoded).split(',').map(Number);
      const found: Mark[] = [];
      for (let i = 0; i + 1 < positions.length; i += 2) {
        const [start, end] = [positions[i], Math.min(positions[i + 1], clue.length)];
        if (Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start < end) {
          found.push({ kind, start, end });
        }
      }
      return found;
    });
    return { clue, answer, marks: sortMarks(marks), letterHints: params.get('h') === '1' };
  } catch {
    return null;
  }
};
