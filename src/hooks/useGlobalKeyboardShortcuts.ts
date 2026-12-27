// React hook for global keyboard shortcuts integration
import { useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '../store';
import { KeyboardHandler } from '../services/KeyboardHandler';
import { SpeedController } from '../services/SpeedController';
import { SessionManager } from '../services/SessionManager';

interface UseGlobalKeyboardShortcutsProps {
  speedController: SpeedController;
  sessionManager: SessionManager;
  onNavigate?: (direction: 'forward' | 'backward', wordCount: number) => void;
}

export const useGlobalKeyboardShortcuts = ({
  speedController,
  sessionManager,
  onNavigate
}: UseGlobalKeyboardShortcutsProps) => {
  const keyboardHandlerRef = useRef<KeyboardHandler | null>(null);
  
  const {
    isPlaying,
    processedText,
    currentWordIndex,
    togglePlayback,
    setCurrentWordIndex
  } = useAppStore();

  // Handle play/pause toggle
  const handlePlayPause = useCallback(() => {
    if (isPlaying) {
      speedController.pause();
    } else {
      speedController.play();
    }
    togglePlayback();
  }, [isPlaying, speedController, togglePlayback]);

  // Handle navigation backward (5 words)
  const handleNavigateBackward = useCallback((wordCount: number) => {
    if (!processedText) return;

    const newIndex = Math.max(0, currentWordIndex - wordCount);
    
    // Update store state
    setCurrentWordIndex(newIndex);
    
    // Save progress
    sessionManager.saveProgress(newIndex);
    
    // Call external navigation handler if provided
    if (onNavigate) {
      onNavigate('backward', wordCount);
    }
  }, [processedText, currentWordIndex, setCurrentWordIndex, sessionManager, onNavigate]);

  // Handle navigation forward (5 words)
  const handleNavigateForward = useCallback((wordCount: number) => {
    if (!processedText) return;

    const newIndex = Math.min(processedText.totalWords - 1, currentWordIndex + wordCount);
    
    // Update store state
    setCurrentWordIndex(newIndex);
    
    // Save progress
    sessionManager.saveProgress(newIndex);
    
    // Call external navigation handler if provided
    if (onNavigate) {
      onNavigate('forward', wordCount);
    }
  }, [processedText, currentWordIndex, setCurrentWordIndex, sessionManager, onNavigate]);

  // Initialize keyboard handler
  useEffect(() => {
    if (!keyboardHandlerRef.current) {
      keyboardHandlerRef.current = new KeyboardHandler({
        onPlayPause: handlePlayPause,
        onNavigateBackward: handleNavigateBackward,
        onNavigateForward: handleNavigateForward
      });
      
      // Enable the keyboard handler
      keyboardHandlerRef.current.enable();
    }

    // Update configuration when callbacks change
    keyboardHandlerRef.current.updateConfig({
      onPlayPause: handlePlayPause,
      onNavigateBackward: handleNavigateBackward,
      onNavigateForward: handleNavigateForward
    });

    // Cleanup on unmount
    return () => {
      if (keyboardHandlerRef.current) {
        keyboardHandlerRef.current.destroy();
        keyboardHandlerRef.current = null;
      }
    };
  }, [handlePlayPause, handleNavigateBackward, handleNavigateForward]);

  // Enable/disable keyboard handler based on whether text is loaded
  useEffect(() => {
    if (keyboardHandlerRef.current) {
      if (processedText) {
        keyboardHandlerRef.current.enable();
      } else {
        // Keep enabled even without text for play/pause functionality
        // but navigation won't work without text (handled in callbacks)
        keyboardHandlerRef.current.enable();
      }
    }
  }, [processedText]);

  // Return control functions for external use
  return {
    enableKeyboardShortcuts: () => keyboardHandlerRef.current?.enable(),
    disableKeyboardShortcuts: () => keyboardHandlerRef.current?.disable(),
    isKeyboardEnabled: () => keyboardHandlerRef.current?.isKeyboardHandlerEnabled() ?? false
  };
};