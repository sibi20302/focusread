// Connects the keyboard to the reader: Space plays and pauses, arrows move 5 words
import { useEffect } from 'react';
import { useAppStore } from '../store';
import { KeyboardHandler } from '../services/KeyboardHandler';

export const useGlobalKeyboardShortcuts = () => {
  const hasText = useAppStore((state) => state.processedText !== null);

  useEffect(() => {
    // With no text loaded, Space must keep working on the input screen's buttons
    if (!hasText) return;

    const { togglePlayback, navigateByWords } = useAppStore.getState();
    const handler = new KeyboardHandler({
      onPlayPause: togglePlayback,
      onNavigateBackward: (count) => navigateByWords(-count),
      onNavigateForward: (count) => navigateByWords(count)
    });
    handler.enable();
    return () => handler.destroy();
  }, [hasText]);
};
