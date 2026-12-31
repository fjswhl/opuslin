import { useEffect, useRef, useState } from 'react';
import type { Result, WorkQuery } from './types';

export function useWorks(request: WorkQuery) {
  const worker = useRef<Worker | null>(null);
  const [attempt, retry] = useState(0);
  const [answer, setAnswer] = useState<{ key: string; id: number; value: Result }>();
  const sequence = useRef(0);
  const { term, group, state, offset, limit, id, author } = request;
  // List rows already include the score editions, movements and matched part.
  // Reuse the selected row and keep the same list available when going back.
  const key = JSON.stringify([term, group, state, offset, limit, author, attempt]);
  const cached = answer?.key === key ? answer : undefined;
  const selected = id && cached?.id === 0 ? cached.value.rows.find((w) => w.id === id) : undefined;
  const result = selected?.scores.length
    ? { rows: [selected], total: 1, part: selected.matchedPart ?? 0 }
    : cached?.id === id
      ? cached.value
      : undefined;
  const resolved = !!result;
  useEffect(() => {
    const serial = ++sequence.current;
    if (resolved) return;
    function setResult(value: Result) {
      if (sequence.current === serial) setAnswer({ key, id, value });
    }
    const timer = window.setTimeout(
      () => {
        const failed = () => setResult({ rows: [], total: 0, part: 0, error: true });
        try {
          if (!worker.current) {
            worker.current = new Worker(new URL('./works.worker.ts', import.meta.url), {
              type: 'module',
            });
          }
          const current = worker.current;
          current.onmessage = (e) => {
            if (e.data.serial === serial) setResult(e.data);
          };
          current.onerror = failed;
          current.postMessage({ serial, term, group, state, offset, limit, id, author });
        } catch {
          failed();
        }
      },
      term && !id ? 150 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [term, group, state, offset, limit, id, author, key, resolved]);
  useEffect(
    () => () => {
      worker.current?.terminate();
      worker.current = null;
    },
    [],
  );
  return {
    result,
    restart() {
      worker.current?.terminate();
      worker.current = null;
      retry((n) => n + 1);
    },
  };
}
