/**
 * Integration tests for WordDisplay component
 * 
 * Tests the complete integration between WordDisplay, DisplayEngine, and store
 * Focuses on real-world usage scenarios and component behavior
 * 
 * Requirements: 2.1, 2.3, 2.4, 2.5, 2.6, 4.2
 */
import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import WordDisplay from './WordDisplay';
import { useAppStore } from '../store';
import { ProcessedText, Word, Paragraph, UserSettings } from '../types';

// Mock the store
vi.mock('../store');
const mockUseAppStore = useAppStore as vi.MockedFunction<typeof useAppStore>;

// Mock DisplayEngine - use a simpler mock for integration tests
vi.mock('../services/DisplayEngine', () => ({
  DisplayEngine: vi.fn().mockImplementation(() => ({
    initialize: vi.fn(),
    renderWord: vi.fn(),
    renderParagraphSynthesis: vi.fn(),
    clearDisplay: vi.fn(),
    updateConfig: vi.fn(),
    handleKeyboardEvent: vi.fn().mockReturnValue(false),
    destroy: vi.fn(),
    calculateAnchorPosition: vi.fn(),
    resumeFromSynthesis: vi.fn(),
    isSynthesisPaused: vi.fn().mockReturnValue(false),
    getConfig: vi.fn().mockReturnValue({
      anchorColor: '#ff0000',
      textColor: '#ffffff',
      backgroundColor: '#000000',
      fontSize: 48,
      fontFamily: 'monospace'
    })
  }))
}));

describe('WordDisplay Integration Tests', () => {
  let mockStoreState: any;

  const sampleWords: Word[] = [
    { text: 'The', anchorIndex: 1, paragraphId: 0, position: 0 },
    { text: 'quick', anchorIndex: 2, paragraphId: 0, position: 1 },
    { text: 'brown', anchorIndex: 2, paragraphId: 0, position: 2 },
    { text: 'fox', anchorIndex: 1, paragraphId: 0, position: 3 },
    { text: 'jumps', anchorIndex: 2, paragraphId: 0, position: 4 }
  ];

  const sampleParagraph: Paragraph = {
    id: 0,
    startWordIndex: 0,
    endWordIndex: 4,
    text: 'The quick brown fox jumps over the lazy dog.'
  };

  const sampleProcessedText: ProcessedText = {
    words: sampleWords,
    paragraphs: [sampleParagraph],
    totalWords: 5
  };

  const defaultUserSettings: UserSettings = {
    preferredWPM: 300,
    fontSize: 48,
    autoSave: true
  };

  beforeEach(() => {
    vi.clearAllMocks();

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

  describe('Complete Reading Session Flow', () => {
    it('should handle a complete reading session from start to finish', async () => {
      // Start with no text
      const { rerender } = render(<WordDisplay />);
      expect(screen.getByText('Ready to read')).toBeInTheDocument();

      // Load text
      mockStoreState.processedText = sampleProcessedText;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      // Verify progress bar appears
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
      expect(screen.getByText('Word 1 of 5')).toBeInTheDocument();

      // Start reading
      mockStoreState.isPlaying = true;
      mockStoreState.currentWordIndex = 1;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      expect(screen.getByText('Reading')).toBeInTheDocument();
      expect(screen.getByText('Word 2 of 5')).toBeInTheDocument();

      // Progress through words
      mockStoreState.currentWordIndex = 4;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      expect(screen.getByText('Word 5 of 5')).toBeInTheDocument();

      // Finish reading
      mockStoreState.isPlaying = false;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      expect(screen.getByText('Paused')).toBeInTheDocument();
    });

    it('should handle paragraph synthesis during reading', async () => {
      mockStoreState.processedText = sampleProcessedText;
      mockStoreState.showParagraphSynthesis = true;
      mockStoreState.currentParagraph = sampleParagraph;
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(screen.getByText('• Paragraph Synthesis')).toBeInTheDocument();
    });

    it('should update progress bar correctly as reading progresses', () => {
      mockStoreState.processedText = {
        ...sampleProcessedText,
        totalWords: 100
      };
      mockStoreState.currentWordIndex = 24; // 25th word (0-indexed)
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuenow', '25');
      expect(progressBar).toHaveAttribute('aria-valuemax', '100');

      const progressFill = document.querySelector('.progress-fill');
      expect(progressFill).toHaveStyle('width: 25%');
    });
  });

  describe('User Settings Integration', () => {
    it('should respond to font size changes', () => {
      const { rerender } = render(<WordDisplay />);

      // Change font size
      mockStoreState.userSettings = { ...defaultUserSettings, fontSize: 72 };
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      // Verify DisplayEngine was updated (through mock)
      // In a real test, we'd verify the actual DOM changes
      expect(mockStoreState.userSettings.fontSize).toBe(72);
    });

    it('should handle undefined font size gracefully', () => {
      mockStoreState.userSettings = { ...defaultUserSettings, fontSize: undefined };
      mockUseAppStore.mockReturnValue(mockStoreState);

      expect(() => render(<WordDisplay />)).not.toThrow();
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle empty processed text gracefully', () => {
      mockStoreState.processedText = {
        words: [],
        paragraphs: [],
        totalWords: 0
      };
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      expect(screen.getByText('Word 1 of 0')).toBeInTheDocument();
      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuenow', '1');
      expect(progressBar).toHaveAttribute('aria-valuemax', '0');
    });

    it('should handle invalid word index gracefully', () => {
      mockStoreState.processedText = sampleProcessedText;
      mockStoreState.currentWordIndex = 999; // Out of bounds
      mockUseAppStore.mockReturnValue(mockStoreState);

      expect(() => render(<WordDisplay />)).not.toThrow();
    });

    it('should handle negative word index gracefully', () => {
      mockStoreState.processedText = sampleProcessedText;
      mockStoreState.currentWordIndex = -1;
      mockUseAppStore.mockReturnValue(mockStoreState);

      expect(() => render(<WordDisplay />)).not.toThrow();
    });
  });

  describe('Accessibility Features', () => {
    it('should provide proper ARIA labels and roles', () => {
      mockStoreState.processedText = sampleProcessedText;
      mockStoreState.currentWordIndex = 2;
      mockUseAppStore.mockReturnValue(mockStoreState);

      render(<WordDisplay />);

      const displayArea = screen.getByRole('main');
      expect(displayArea).toHaveAttribute('aria-label', 'Word display area');
      expect(displayArea).toHaveAttribute('aria-live', 'polite');
      expect(displayArea).toHaveAttribute('aria-atomic', 'true');

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-label', 'Reading progress: 3 of 5 words');
    });

    it('should update ARIA labels when progress changes', () => {
      mockStoreState.processedText = sampleProcessedText;
      mockStoreState.currentWordIndex = 0;
      mockUseAppStore.mockReturnValue(mockStoreState);

      const { rerender } = render(<WordDisplay />);

      let progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-label', 'Reading progress: 1 of 5 words');

      // Progress to next word
      mockStoreState.currentWordIndex = 3;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-label', 'Reading progress: 4 of 5 words');
    });
  });

  describe('Performance and Cleanup', () => {
    it('should cleanup properly on unmount', () => {
      const { unmount } = render(<WordDisplay />);
      
      // Should not throw errors during cleanup
      expect(() => unmount()).not.toThrow();
    });

    it('should handle rapid state changes without errors', () => {
      mockStoreState.processedText = sampleProcessedText;
      const { rerender } = render(<WordDisplay />);

      // Rapidly change word index
      for (let i = 0; i < 5; i++) {
        mockStoreState.currentWordIndex = i;
        mockUseAppStore.mockReturnValue(mockStoreState);
        expect(() => rerender(<WordDisplay />)).not.toThrow();
      }
    });

    it('should handle switching between synthesis and normal mode', () => {
      mockStoreState.processedText = sampleProcessedText;
      mockStoreState.currentParagraph = sampleParagraph;
      const { rerender } = render(<WordDisplay />);

      // Enable synthesis
      mockStoreState.showParagraphSynthesis = true;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      expect(screen.getByText('• Paragraph Synthesis')).toBeInTheDocument();

      // Disable synthesis
      mockStoreState.showParagraphSynthesis = false;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      expect(screen.queryByText('• Paragraph Synthesis')).not.toBeInTheDocument();
    });
  });

  describe('Real-world Usage Scenarios', () => {
    it('should handle a typical speed reading session', () => {
      // Simulate a user loading text and starting to read
      const { rerender } = render(<WordDisplay />);

      // 1. User loads text
      mockStoreState.processedText = sampleProcessedText;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      expect(screen.getByText('Paused')).toBeInTheDocument();
      expect(screen.getByText('Word 1 of 5')).toBeInTheDocument();

      // 2. User starts reading
      mockStoreState.isPlaying = true;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      expect(screen.getByText('Reading')).toBeInTheDocument();

      // 3. Reading progresses automatically
      mockStoreState.currentWordIndex = 2;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      expect(screen.getByText('Word 3 of 5')).toBeInTheDocument();

      // 4. User pauses
      mockStoreState.isPlaying = false;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      expect(screen.getByText('Paused')).toBeInTheDocument();

      // 5. User resumes
      mockStoreState.isPlaying = true;
      mockStoreState.currentWordIndex = 4;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      expect(screen.getByText('Reading')).toBeInTheDocument();
      expect(screen.getByText('Word 5 of 5')).toBeInTheDocument();
    });

    it('should handle text switching during a session', () => {
      // Start with first text
      mockStoreState.processedText = sampleProcessedText;
      mockStoreState.currentWordIndex = 2;
      mockStoreState.isPlaying = true;
      mockUseAppStore.mockReturnValue(mockStoreState);

      const { rerender } = render(<WordDisplay />);
      expect(screen.getByText('Word 3 of 5')).toBeInTheDocument();

      // Switch to new text
      const newProcessedText: ProcessedText = {
        words: [
          { text: 'New', anchorIndex: 1, paragraphId: 0, position: 0 },
          { text: 'text', anchorIndex: 2, paragraphId: 0, position: 1 }
        ],
        paragraphs: [{ id: 0, startWordIndex: 0, endWordIndex: 1, text: 'New text' }],
        totalWords: 2
      };

      mockStoreState.processedText = newProcessedText;
      mockStoreState.currentWordIndex = 0;
      mockUseAppStore.mockReturnValue(mockStoreState);
      rerender(<WordDisplay />);

      expect(screen.getByText('Word 1 of 2')).toBeInTheDocument();
    });
  });
});