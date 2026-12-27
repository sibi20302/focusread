// Moves the reader forward at the chosen speed
import { useEffect } from 'react';
import { useAppStore } from '../store';

export const useReadingClock = () => {
  const isPlaying = useAppStore((state) => state.isPlaying);

  useEffect(() => {
    if (!isPlaying) return;

    let frame = 0;
    let wordStart: number | null = null;

    const tick = (now: number) => {
      const { currentSpeed, advance } = useAppStore.getState();
      const interval = 60000 / currentSpeed;
      if (wordStart === null) wordStart = now;

      if (now - wordStart >= interval) {
        // Carry the leftover milliseconds into the next word. Restarting from
        // `now` would add up to a frame per word and slow 800 WPM to about 720.
        // After a stall (a hidden tab, say) start fresh instead of racing.
        wordStart = now - wordStart > interval * 2 ? now : wordStart + interval;
        advance();
      }
      if (useAppStore.getState().isPlaying) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isPlaying]);
};
