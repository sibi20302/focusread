/**
 * Unit tests for WordDisplay component
 * 
 * Tests the main display area functionality including:
 * - Component initialization and DisplayEngine integration
 * - Word rendering with fixed anchor positioning
 * - Paragraph synthesis display mode
 * - Progress tracking and status indicators
 * - Keyboard event handling for synthesis control
 * 
 * Requirements: 2.1, 2.3, 2.4, 2.5, 2.6, 4.2
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import WordDisplay from './WordDisplay';
import { useAppStore } from '../store';
import { DisplayEngine } from '../services/DisplayEngine';
import { ProcessedText, Word, Paragraph, UserSettings } from '../types';

// Mock the DisplayEngine
vi.mock('../services/DisplayEngine');
const MockDisplayEngine = DisplayEngine as vi.MockedClass<typeof DisplayEngine>;

// Mock the store
vi.mock('../store');
const mockUseAppStore = useAppStore as vi.MockedFunction<typeof useAppStore>;

describe('WordDisplay Component', () => {
  let mockDisplayEngine: vi.Mocked<DisplayEngine>;
  let mockStoreState: any;

  const sampleWord: Word = {
    text: 'example',
    anchorIndex: 2,
    paragraphId: 0,
    position: 0
  };

  const sampleParagraph: Paragraph = {
    id: 0,
    startWordIndex: 0,
    endWordIndex: 4,
    text: 'This is a sample paragraph for testing synthesis display.'
  };

  const sampleProcessedText: ProcessedText = {
    words: [sampleWord],
    paragraphs: [sampleParagraph],
    totalWords: 1
  };

  const defaultUserSettings: UserSettings = {
    preferredWPM: 300,
    fontSize: 48,
    autoSave: true
  };

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();

    // Create mock DisplayEngine instance
    mockDisplayEngine = {
      initialize: vi.fn(),
      renderWord: vi.fn(),
      renderParagraphSynthesis: vi.fn(),
      clearDisplay: vi.fn(),
      updateConfig: vi.fn(),
      handleKeyboardEvent: vi.fn(),
      destroy: vi.fn(),
      calculateAnchorPosition: vi.fn(),
      resumeFromSynthesis: vi.fn(),
      isSynthesisPaused: vi.fn(),
      getConfig: vi.fn()
    } as any;

    MockDisplayEngine.mockImplementation(() => mockDisplayEngine);

    // Default store state
    mockStoreState = {
      processedText: null,
      currentWordIndex: 0,
      isPlaying: false,
      showParagraphSynthesis: false,
      currentParagraph: null,
      userSettings: defaultUserSettings
    };

    mockUseAppStore.mockReturnValue(mockStoreState);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Component Initialization', () => {
    it('should render without crashing', () => {
      render(<WordDisplay />);
      expect(screen.getByRole('main')).toBeInTheDocument();
    });

    it('should initialize DisplayEngine on mount', () => {
      render(<WordDisplay />);
      expect(MockDisplayEngine).toHaveBeenCalledTimes(1);
      expect(mockDisplayEngine.initialize).toHaveBeenCalledTimes(1);
    });

    it('should apply user settings to DisplayEngine config', () => {
      mockStoreState.userSettings = { ...defaultUserSettings, fontSize: 64 };
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);
      
      expect(mockDisplayEngine.updateConfig).toHaveBeenCalledWith({
        fontSize: 64
      });
    });

    it('should show ready message when no text is loaded', () => {
      render(<WordDisplay />);
      expect(screen.getByText('Ready to read')).toBeInTheDocument();
      expect(screen.getByText('Load text to begin speed reading')).toBeInTheDocument();
    });

    it('should cleanup DisplayEngine on unmount', () => {
      const { unmount } = render(<WordDisplay />);
      unmount();
      expect(mockDisplayEngine.destroy).toHaveBeenCalledTimes(1);
    });
  });

  describe('Word Rendering', () => {
    it('should render current word when processedText is available', () => {
      mockStoreState.processedText = sampleProcessedText;
      mockStoreState.currentWordIndex = 0;
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(mockDisplayEngine.renderWord).toHaveBeenCalledWith(
        sampleWord,
        { x: 0, y: 0 }
      );
    });

    it('should not render word when currentWordIndex is invalid', () => {
      mockStoreState.processedText = sampleProcessedText;
      mockStoreState.currentWordIndex = -1;
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(mockDisplayEngine.renderWord).not.toHaveBeenCalled();
    });

    it('should not render word when no processedText is available', () => {
      mockStoreState.processedText = null;
      mockStoreState.currentWordIndex = 0;
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(mockDisplayEngine.renderWord).not.toHaveBeenCalled();
    });

    it('should clear display when processedText becomes null', () => {
      // Start with text
      mockStoreState.processedText = sampleProcessedText;
      const { rerender } = render(<WordDisplay />);

      // Clear text
      mockStoreState.processedText = null;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      expect(mockDisplayEngine.clearDisplay).toHaveBeenCalled();
    });
  });

  describe('Paragraph Synthesis Display', () => {
    it('should render paragraph synthesis when enabled', () => {
      mockStoreState.processedText = sampleProcessedText;
      mockStoreState.showParagraphSynthesis = true;
      mockStoreState.currentParagraph = sampleParagraph;
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(mockDisplayEngine.renderParagraphSynthesis).toHaveBeenCalledWith(
        sampleParagraph,
        expect.any(Function)
      );
    });

    it('should not render paragraph synthesis when disabled', () => {
      mockStoreState.processedText = sampleProcessedText;
      mockStoreState.showParagraphSynthesis = false;
      mockStoreState.currentParagraph = sampleParagraph;
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(mockDisplayEngine.renderParagraphSynthesis).not.toHaveBeenCalled();
      expect(mockDisplayEngine.renderWord).toHaveBeenCalled();
    });

    it('should not render paragraph synthesis when no current paragraph', () => {
      mockStoreState.processedText = sampleProcessedText;
      mockStoreState.showParagraphSynthesis = true;
      mockStoreState.currentParagraph = null;
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(mockDisplayEngine.renderParagraphSynthesis).not.toHaveBeenCalled();
      expect(mockDisplayEngine.renderWord).toHaveBeenCalled();
    });
  });

  describe('Progress Tracking', () => {
    it('should show progress bar when text is loaded', () => {
      mockStoreState.processedText = {
        ...sampleProcessedText,
        totalWords: 10
      };
      mockStoreState.currentWordIndex = 4; // 5th word (0-indexed)
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toBeInTheDocument();
      expect(progressBar).toHaveAttribute('aria-valuenow', '5');
      expect(progressBar).toHaveAttribute('aria-valuemax', '10');
    });

    it('should calculate correct progress percentage', () => {
      mockStoreState.processedText = {
        ...sampleProcessedText,
        totalWords: 100
      };
      mockStoreState.currentWordIndex = 49; // 50th word (0-indexed)
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      const progressFill = document.querySelector('.progress-fill');
      expect(progressFill).toHaveStyle('width: 50%');
    });

    it('should not show progress bar when no text is loaded', () => {
      mockStoreState.processedText = null;
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });
  });

  describe('Status Indicators', () => {
    beforeEach(() => {
      mockStoreState.processedText = sampleProcessedText;
      mockUseAppStore.mockReturnValue(mockStoreState);
    });

    it('should show reading status when playing', () => {
      mockStoreState.isPlaying = true;
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(screen.getByText('Reading')).toBeInTheDocument();
      expect(document.querySelector('.status-indicator')).toHaveClass('bg-green-500');
    });

    it('should show paused status when not playing', () => {
      mockStoreState.isPlaying = false;
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(screen.getByText('Paused')).toBeInTheDocument();
      expect(document.querySelector('.status-indicator')).toHaveClass('bg-yellow-500');
    });

    it('should show synthesis indicator when paragraph synthesis is active', () => {
      mockStoreState.showParagraphSynthesis = true;
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(screen.getByText('• Paragraph Synthesis')).toBeInTheDocument();
    });

    it('should show word counter', () => {
      mockStoreState.processedText = {
        ...sampleProcessedText,
        totalWords: 100
      };
      mockStoreState.currentWordIndex = 24; // 25th word (0-indexed)
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(screen.getByText('Word 25 of 100')).toBeInTheDocument();
    });

    it('should not show status bar when no text is loaded', () => {
      mockStoreState.processedText = null;
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(screen.queryByText(/Word \d+ of \d+/)).not.toBeInTheDocument();
    });
  });

  describe('Keyboard Event Handling', () => {
    it('should handle keyboard events through DisplayEngine', () => {
      mockDisplayEngine.handleKeyboardEvent.mockReturnValue(true);
      
      render(<WordDisplay />);

      const keyEvent = new KeyboardEvent('keydown', { key: ' ', code: 'Space' });
      fireEvent(document, keyEvent);

      expect(mockDisplayEngine.handleKeyboardEvent).toHaveBeenCalledWith(keyEvent);
    });

    it('should prevent default when DisplayEngine handles the event', () => {
      mockDisplayEngine.handleKeyboardEvent.mockReturnValue(true);
      
      render(<WordDisplay />);

      const keyEvent = new KeyboardEvent('keydown', { key: ' ', code: 'Space' });
      const preventDefaultSpy = vi.spyOn(keyEvent, 'preventDefault');
      
      fireEvent(document, keyEvent);

      expect(preventDefaultSpy).toHaveBeenCalled();
    });

    it('should not prevent default when DisplayEngine does not handle the event', () => {
      mockDisplayEngine.handleKeyboardEvent.mockReturnValue(false);
      
      render(<WordDisplay />);

      const keyEvent = new KeyboardEvent('keydown', { key: 'a', code: 'KeyA' });
      const preventDefaultSpy = vi.spyOn(keyEvent, 'preventDefault');
      
      fireEvent(document, keyEvent);

      expect(preventDefaultSpy).not.toHaveBeenCalled();
    });

    it('should cleanup keyboard event listener on unmount', () => {
      const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');
      
      const { unmount } = render(<WordDisplay />);
      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
    });
  });

  describe('Configuration Updates', () => {
    it('should update DisplayEngine config when user settings change', () => {
      const { rerender } = render(<WordDisplay />);

      // Change font size
      mockStoreState.userSettings = { ...defaultUserSettings, fontSize: 72 };
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      expect(mockDisplayEngine.updateConfig).toHaveBeenCalledWith({
        fontSize: 72
      });
    });

    it('should use default font size when not specified in settings', () => {
      mockStoreState.userSettings = { ...defaultUserSettings, fontSize: undefined };
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(mockDisplayEngine.updateConfig).toHaveBeenCalledWith({
        fontSize: 48
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      render(<WordDisplay />);

      const displayArea = screen.getByRole('main');
      expect(displayArea).toHaveAttribute('aria-label', 'Word display area');
      expect(displayArea).toHaveAttribute('aria-live', 'polite');
      expect(displayArea).toHaveAttribute('aria-atomic', 'true');
    });

    it('should have accessible progress bar', () => {
      mockStoreState.processedText = {
        ...sampleProcessedText,
        totalWords: 50
      };
      mockStoreState.currentWordIndex = 9; // 10th word (0-indexed)
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-label', 'Reading progress: 10 of 50 words');
      expect(progressBar).toHaveAttribute('aria-valuenow', '10');
      expect(progressBar).toHaveAttribute('aria-valuemin', '0');
      expect(progressBar).toHaveAttribute('aria-valuemax', '50');
    });
  });
});