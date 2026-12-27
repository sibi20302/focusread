/**
 * Unit tests for Controls component
 * Tests playback controls, speed management, and navigation functionality
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Controls from './Controls';
import { SpeedController } from '../services/SpeedController';
import { SessionManager } from '../services/SessionManager';
import { useAppStore } from '../store';
import { ProcessedText } from '../models/ProcessedText';
import { Word } from '../models/Word';
import { Paragraph } from '../models/Paragraph';

// Mock the store
jest.mock('../store');
const mockUseAppStore = useAppStore as jest.MockedFunction<typeof useAppStore>;

// Mock services
jest.mock('../services/SpeedController');
jest.mock('../services/SessionManager');

describe('Controls Component', () => {
  let mockSpeedController: jest.Mocked<SpeedController>;
  let mockSessionManager: jest.Mocked<SessionManager>;
  let mockOnNavigate: jest.Mock;
  let mockStore: any;

  beforeEach(() => {
    // Create mock services
    mockSpeedController = {
      setSpeed: jest.fn(),
      play: jest.fn(),
      pause: jest.fn(),
      getMinWPM: jest.fn().mockReturnValue(150),
      getMaxWPM: jest.fn().mockReturnValue(800),
    } as any;

    mockSessionManager = {
      loadSettings: jest.fn().mockReturnValue({ preferredWPM: 300, fontSize: 24, autoSave: true }),
      saveSettings: jest.fn(),
    } as any;

    mockOnNavigate = jest.fn();

    // Create mock store state
    mockStore = {
      isPlaying: false,
      currentSpeed: 300,
      processedText: null,
      currentWordIndex: 0,
      togglePlayback: jest.fn(),
      setCurrentSpeed: jest.fn(),
    };

    mockUseAppStore.mockReturnValue(mockStore);

    // Clear all mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    // Clean up any event listeners
    document.removeEventListener('keydown', jest.fn());
  });

  describe('Rendering', () => {
    it('should render all control elements', () => {
      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      // Check for main control buttons
      expect(screen.getByTitle(/Play \(Spacebar\)/)).toBeInTheDocument();
      expect(screen.getByTitle(/Rewind 5 words/)).toBeInTheDocument();
      expect(screen.getByTitle(/Skip 5 words/)).toBeInTheDocument();

      // Check for speed slider
      expect(screen.getByLabelText(/Reading Speed/)).toBeInTheDocument();

      // Check for progress display
      expect(screen.getByText(/Progress/)).toBeInTheDocument();
      expect(screen.getByText(/Speed/)).toBeInTheDocument();
    });

    it('should show correct play/pause button state', () => {
      mockStore.isPlaying = true;
      mockUseAppStore.mockReturnValue(mockStore);

      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      expect(screen.getByTitle(/Pause \(Spacebar\)/)).toBeInTheDocument();
      expect(screen.getByText(/⏸️ Pause/)).toBeInTheDocument();
    });

    it('should display current speed correctly', () => {
      mockStore.currentSpeed = 450;
      mockUseAppStore.mockReturnValue(mockStore);

      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      expect(screen.getByText(/450 WPM/)).toBeInTheDocument();
    });
  });

  describe('Play/Pause Controls', () => {
    it('should handle play button click', () => {
      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      const playButton = screen.getByTitle(/Play \(Spacebar\)/);
      fireEvent.click(playButton);

      expect(mockSpeedController.play).toHaveBeenCalledTimes(1);
      expect(mockStore.togglePlayback).toHaveBeenCalledTimes(1);
    });

    it('should handle pause button click', () => {
      mockStore.isPlaying = true;
      mockUseAppStore.mockReturnValue(mockStore);

      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      const pauseButton = screen.getByTitle(/Pause \(Spacebar\)/);
      fireEvent.click(pauseButton);

      expect(mockSpeedController.pause).toHaveBeenCalledTimes(1);
      expect(mockStore.togglePlayback).toHaveBeenCalledTimes(1);
    });
  });

  describe('Speed Controls', () => {
    it('should handle speed slider changes', async () => {
      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      const speedSlider = screen.getByLabelText(/Reading Speed/);
      fireEvent.change(speedSlider, { target: { value: '500' } });

      await waitFor(() => {
        expect(mockSpeedController.setSpeed).toHaveBeenCalledWith(500);
        expect(mockStore.setCurrentSpeed).toHaveBeenCalledWith(500);
        expect(mockSessionManager.saveSettings).toHaveBeenCalled();
      });
    });

    it('should handle invalid speed values gracefully', async () => {
      mockSpeedController.setSpeed.mockImplementation(() => {
        throw new Error('Invalid WPM');
      });

      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      const speedSlider = screen.getByLabelText(/Reading Speed/);
      fireEvent.change(speedSlider, { target: { value: '1000' } });

      await waitFor(() => {
        expect(mockSpeedController.setSpeed).toHaveBeenCalledWith(1000);
        // Should not update store on error
        expect(mockStore.setCurrentSpeed).not.toHaveBeenCalledWith(1000);
      });
    });
  });

  describe('Navigation Controls', () => {
    beforeEach(() => {
      // Create mock processed text
      const words = [
        new Word('word1', 0, 0, 0),
        new Word('word2', 0, 0, 1),
        new Word('word3', 0, 0, 2),
        new Word('word4', 0, 0, 3),
        new Word('word5', 0, 0, 4),
        new Word('word6', 0, 0, 5),
        new Word('word7', 0, 0, 6),
      ];
      const paragraphs = [new Paragraph(0, 0, 6, 'Test paragraph')];
      const processedText = new ProcessedText(words, paragraphs);

      mockStore.processedText = processedText;
      mockStore.currentWordIndex = 3; // Middle position
      mockUseAppStore.mockReturnValue(mockStore);
    });

    it('should handle rewind button click', () => {
      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      const rewindButton = screen.getByTitle(/Rewind 5 words/);
      fireEvent.click(rewindButton);

      expect(mockOnNavigate).toHaveBeenCalledWith('backward', 5);
    });

    it('should handle skip button click', () => {
      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      const skipButton = screen.getByTitle(/Skip 5 words/);
      fireEvent.click(skipButton);

      expect(mockOnNavigate).toHaveBeenCalledWith('forward', 5);
    });

    it('should disable rewind button at start of text', () => {
      mockStore.currentWordIndex = 0;
      mockUseAppStore.mockReturnValue(mockStore);

      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      const rewindButton = screen.getByTitle(/Rewind 5 words/);
      expect(rewindButton).toBeDisabled();
    });

    it('should disable skip button at end of text', () => {
      mockStore.currentWordIndex = 6; // Last word (0-indexed)
      mockUseAppStore.mockReturnValue(mockStore);

      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      const skipButton = screen.getByTitle(/Skip 5 words/);
      expect(skipButton).toBeDisabled();
    });
  });

  describe('Keyboard Shortcuts', () => {
    it('should handle spacebar for play/pause', () => {
      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      // Simulate spacebar press
      fireEvent.keyDown(document, { code: 'Space' });

      expect(mockSpeedController.play).toHaveBeenCalledTimes(1);
      expect(mockStore.togglePlayback).toHaveBeenCalledTimes(1);
    });

    it('should handle left arrow for rewind', () => {
      // Set up processed text
      const words = [new Word('word1', 0, 0, 0), new Word('word2', 0, 0, 1)];
      const paragraphs = [new Paragraph(0, 0, 1, 'Test')];
      mockStore.processedText = new ProcessedText(words, paragraphs);
      mockStore.currentWordIndex = 1;
      mockUseAppStore.mockReturnValue(mockStore);

      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      // Simulate left arrow press
      fireEvent.keyDown(document, { code: 'ArrowLeft' });

      expect(mockOnNavigate).toHaveBeenCalledWith('backward', 5);
    });

    it('should handle right arrow for skip', () => {
      // Set up processed text
      const words = [new Word('word1', 0, 0, 0), new Word('word2', 0, 0, 1)];
      const paragraphs = [new Paragraph(0, 0, 1, 'Test')];
      mockStore.processedText = new ProcessedText(words, paragraphs);
      mockStore.currentWordIndex = 0;
      mockUseAppStore.mockReturnValue(mockStore);

      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      // Simulate right arrow press
      fireEvent.keyDown(document, { code: 'ArrowRight' });

      expect(mockOnNavigate).toHaveBeenCalledWith('forward', 5);
    });
  });

  describe('Progress Display', () => {
    it('should show correct progress information', () => {
      const words = Array.from({ length: 100 }, (_, i) => new Word(`word${i}`, 0, 0, i));
      const paragraphs = [new Paragraph(0, 0, 99, 'Test paragraph')];
      mockStore.processedText = new ProcessedText(words, paragraphs);
      mockStore.currentWordIndex = 49; // 50th word (0-indexed)
      mockUseAppStore.mockReturnValue(mockStore);

      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      expect(screen.getByText(/50 \/ 100 \(50%\)/)).toBeInTheDocument();
    });

    it('should show "No text loaded" when no processed text', () => {
      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      expect(screen.getByText(/No text loaded/)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels and keyboard shortcuts help', () => {
      render(
        <Controls
          speedController={mockSpeedController}
          sessionManager={mockSessionManager}
          onNavigate={mockOnNavigate}
        />
      );

      // Check for keyboard shortcuts help
      expect(screen.getByText(/Play\/Pause/)).toBeInTheDocument();
      expect(screen.getByText(/Rewind 5/)).toBeInTheDocument();
      expect(screen.getByText(/Skip 5/)).toBeInTheDocument();

      // Check for proper button titles (tooltips)
      expect(screen.getByTitle(/Play \(Spacebar\)/)).toBeInTheDocument();
      expect(screen.getByTitle(/Rewind 5 words \(Left Arrow\)/)).toBeInTheDocument();
      expect(screen.getByTitle(/Skip 5 words \(Right Arrow\)/)).toBeInTheDocument();
    });
  });
});