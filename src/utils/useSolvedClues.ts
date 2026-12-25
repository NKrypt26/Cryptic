import { useCallback, useState } from 'react';

const KEY = 'cryptic-past-solved';

const load = (): Set<number> => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return new Set(Array.isArray(saved) ? saved.filter((n) => Number.isInteger(n)) : []);
  } catch {
    return new Set();
  }
};

/** Which past clues have been solved, remembered in this browser. */
export const useSolvedClues = (): [Set<number>, (number: number) => void] => {
  const [solved, setSolved] = useState(load);
  const markSolved = useCallback((number: number) => {
    // Read again first, so another open tab's progress isn't lost.
    const next = load().add(number);
    setSolved(next);
    try {
      localStorage.setItem(KEY, JSON.stringify([...next]));
    } catch {
      // Private browsing: progress just lasts for this visit.
    }
  }, []);
  return [solved, markSolved];
};
