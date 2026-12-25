import { useEffect, useState } from 'react';

/** Copies text and reports for a moment whether it worked (null when there is nothing to report). */
export const useCopy = (): [boolean | null, (text: string) => Promise<void>] => {
  const [copied, setCopied] = useState<boolean | null>(null);

  useEffect(() => {
    if (copied === null) return;
    const timer = setTimeout(() => setCopied(null), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return [copied, copy];
};
