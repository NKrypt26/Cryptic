import { describe, expect, it } from 'vitest';
import pastClues from '../data/pastClues.json';
import {
  addMark, answerWords, blankAnswer, enumeration, hasEnumeration, Mark, moveMarks, normaliseAnswer,
  puzzleFromQuery, puzzleToQuery, segments,
} from './puzzle';

const textOf = (clue: string, marks: Mark[]) => marks.map((m) => [m.kind, clue.slice(m.start, m.end)]);
const mark = (clue: string, kind: Mark['kind'], text: string): Mark => {
  const start = clue.indexOf(text);
  return { kind, start, end: start + text.length };
};

describe('answers', () => {
  it('numbers letters continuously across three or more words', () => {
    const words = answerWords('out of the blue');
    expect(words.map((w) => w.cells.map((c) => c.letter).join(''))).toEqual(['OUT', 'OF', 'THE', 'BLUE']);
    expect(words.flatMap((w) => w.cells.map((c) => c.index))).toEqual([...Array(12).keys()]);
  });
  it('normalises accents, punctuation and stray separators', () => {
    expect(normaliseAnswer("  Crème  brûlée ")).toBe('CREME BRULEE');
    expect(normaliseAnswer("don't - stop -")).toBe('DONT-STOP');
  });
  it('writes letter counts', () => {
    expect(enumeration('jack-in the box')).toBe('(4-2,3,3)');
    expect(enumeration('')).toBe('');
    expect(hasEnumeration('Some clue (4-2, 3)')).toBe(true);
    expect(hasEnumeration('Some clue (say)')).toBe(false);
  });
});

describe('past clues', () => {
  it('take the shape of an unknown answer from the clue', () => {
    expect(enumeration(blankAnswer('Sounds nice (4, 2-1)'))).toBe('(4,2-1)');
    expect(blankAnswer('No letter count')).toBe('');
  });
  it('have answers that fit the letter counts in the clue', () => {
    for (const { number, clue, answer = blankAnswer(clue) } of pastClues as { number: number; clue: string; answer?: string }[]) {
      expect(answer, `clue ${number}`).not.toBe('');
      expect(clue.replace(/, /g, ','), `clue ${number}`).toContain(enumeration(answer));
    }
    expect(new Set(pastClues.map(({ number }) => number)).size).toBe(pastClues.length);
  });
});

describe('marks', () => {
  const clue = 'Present eaten by the reindeer';
  it('trims whitespace and merges overlapping marks of one kind', () => {
    let marks = addMark(clue, [], { kind: 'indicator', start: 7, end: 14 });
    expect(textOf(clue, marks)).toEqual([['indicator', 'eaten']]);
    marks = addMark(clue, marks, { kind: 'indicator', start: 10, end: 16 });
    expect(textOf(clue, marks)).toEqual([['indicator', 'eaten by']]);
    expect(addMark(clue, [], { kind: 'fodder', start: 7, end: 8 })).toEqual([]);
  });
  it('splits fodder under a new indicator but lets a definition overlap', () => {
    const fodder = [mark(clue, 'fodder', 'eaten by the')];
    expect(textOf(clue, addMark(clue, fodder, mark(clue, 'indicator', 'by')))).toEqual([
      ['fodder', 'eaten'], ['indicator', 'by'], ['fodder', 'the'],
    ]);
    const lit = addMark(clue, fodder, { kind: 'definition', start: 0, end: clue.length });
    expect(lit).toHaveLength(2);
    expect(segments(clue, lit)[1]).toEqual({ text: 'eaten by the', kinds: ['definition', 'fodder'] });
  });
  it('follows its words through edits', () => {
    const marks = [mark(clue, 'indicator', 'eaten by')];
    const edit = (after: string) => textOf(after, moveMarks(clue, after, marks));
    expect(edit('A present eaten by the reindeer')).toEqual([['indicator', 'eaten by']]);
    expect(edit('Present eaten up by the reindeer')).toEqual([['indicator', 'eaten up by']]);
    expect(edit('Present the reindeer')).toEqual([]);
    expect(edit('Present eaten by the red deer')).toEqual([['indicator', 'eaten by']]);
    expect(edit('')).toEqual([]);
  });
});

describe('share links', () => {
  it('round-trips a puzzle', () => {
    const clue = 'Fish & chips? 100% “mixed” + up';
    const puzzle = {
      clue, answer: 'OUT OF-THE BLUE', letterHints: true,
      marks: [mark(clue, 'definition', 'Fish'), mark(clue, 'fodder', '100%'), mark(clue, 'indicator', 'up')],
    };
    expect(puzzleFromQuery(puzzleToQuery(puzzle))).toEqual(puzzle);
  });
  it('opens links made by the first version of the site', () => {
    // Clue typed as "|Present| <eaten by> the reindeer", encoded with the original algorithm.
    const old = (s: string) => btoa(s.split('').map((c) => String.fromCharCode(c.charCodeAt(0) + 1)).join(''));
    const puzzle = puzzleFromQuery(
      `?clue=Present%20eaten%20by%20the%20reindeer&a=${old('here')}&p=${old('0,7')}&i=${old('8,16')}`,
    )!;
    expect(puzzle.answer).toBe('HERE');
    expect(puzzle.letterHints).toBe(false);
    expect(textOf(puzzle.clue, puzzle.marks)).toEqual([['definition', 'Present'], ['indicator', 'eaten by']]);
  });
  it('rejects broken links', () => {
    for (const q of ['', '?clue=Hi', '?clue=Hi&a=***', '?a=aWY%3D']) expect(puzzleFromQuery(q)).toBeNull();
  });
});
