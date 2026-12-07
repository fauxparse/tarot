import { useCallback, useEffect, useRef, useState } from "react";

type Run = { frame: number; settle: (completed: boolean) => void };

/** A 0–1 playhead that can be scrubbed, or played towards a target at a steady speed. */
export function useTimeline() {
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const position = useRef(0);
  const run = useRef<Run | null>(null);

  const stop = useCallback(() => {
    const current = run.current;
    if (!current) return;
    cancelAnimationFrame(current.frame);
    run.current = null;
    setPlaying(false);
    current.settle(false);
  }, []);

  const seek = useCallback(
    (to: number) => {
      stop();
      position.current = to;
      setProgress(to);
    },
    [stop],
  );

  /**
   * Moves the playhead to `to`, taking `duration` ms per whole timeline.
   * Resolves true on arrival, false if stopped or scrubbed first.
   */
  const play = useCallback(
    (to: number, duration: number) => {
      stop();
      const from = position.current;
      const span = Math.abs(to - from) * duration;
      const { promise, resolve } = Promise.withResolvers<boolean>();
      let start: number | undefined;
      const tick = (now: number) => {
        start ??= now;
        const t = span > 0 ? Math.min(1, (now - start) / span) : 1;
        position.current = from + (to - from) * t;
        setProgress(position.current);
        if (t < 1) {
          current.frame = requestAnimationFrame(tick);
          return;
        }
        run.current = null;
        setPlaying(false);
        resolve(true);
      };
      const current: Run = { frame: requestAnimationFrame(tick), settle: resolve };
      run.current = current;
      setPlaying(true);
      return promise;
    },
    [stop],
  );

  useEffect(() => stop, [stop]);

  return { progress, playing, seek, play, stop };
}
