// useGlobalKeyboardShortcuts hook tests
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useGlobalKeyboardShortcuts } from './useGlobalKeyboardShortcuts';
import { SpeedController } from '../services/SpeedController';
import { SessionManager } from '../services/SessionManager';
import { useAppStore } from '../store';

// Mock the store
vi.mock('../store');
const mockUseAppStore = useAppStore as vi.MockedFunction<typeof useAppStore>;

describe('useGlobalKeyboardShortcuts', () => {
  let speedController: SpeedController;
  let sessionManager: SessionManager;
  let mockOnNavigate: ReturnType<typeof vi.fn>;
  let mockStoreState: any;

  beforeEach(() => {
    speedController = new SpeedController();
    sessionManager = new SessionManager();
    mockOnNavigate = vi.fn();

    mockStoreState = {
      isPlaying: false,
      processedText: {
        words: Array.from({ length: 100 }, (_, i) => ({
          text: `word${i}`,
          anchorIndex: 1,
          paragraphId: 0,
          position: i
        })),
        paragraphs: [{ id: 0, startWordIndex: 0, endWordIndex: 99, text: 'Sample paragraph' }],
        totalWords: 100
      },
      currentWordIndex: 10,
      togglePlayback: vi.fn(),
      setCurrentWordIndex: vi.fn(),
    };

    mockUseAppStore.mockReturnValue(mockStoreState);

    // Mock SpeedController methods
    vi.spyOn(speedController, 'play');
    vi.spyOn(speedController, 'pause');
    vi.spyOn(sessionManager, 'saveProgress');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialization', () => {
    it('should initialize keyboard shortcuts', () => {
      const { result } = renderHook(() =>
        useGlobalKeyboardShortcuts({
          speedController,
          sessionManager,
          onNavigate: mockOnNavigate
        })
      );

      expect(result.current.isKeyboardEnabled()).toBe(true);
    });

    it('should provide control functions', () => {
      const { result } = renderHook(() =>
        useGlobalKeyboardShortcuts({
          speedController,
          sessionManager,
          onNavigate: mockOnNavigate
        })
      );

      expect(typeof result.current.enableKeyboardShortcuts).toBe('function');
      expect(typeof result.current.disableKeyboardShortcuts).toBe('function');
      expect(typeof result.current.isKeyboardEnabled).toBe('function');
    });
  });

  describe('play/pause functionality', () => {
    it('should handle play when not playing', () => {
      mockStoreState.isPlaying = false;
      mockUseAppStore.mockReturnValue(mockStoreState);

      renderHook(() =>
        useGlobalKeyboardShortcuts({
          speedController,
          sessionManager,
          onNavigate: mockOnNavigate
        })
      );

      // Simulate spacebar press
      act(() => {
        const event = new KeyboardEvent('keydown', { code: 'Space' });
        document.dispatchEvent(event);
      });

      expect(speedController.play).toHaveBeenCalledTimes(1);
      expect(mockStoreState.togglePlayback).toHaveBeenCalledTimes(1);
    });

    it('should handle pause when playing', () => {
      mockStoreState.isPlaying = true;
      mockUseAppStore.mockReturnValue(mockStoreState);

      renderHook(() =>
        useGlobalKeyboardShortcuts({
          speedController,
          sessionManager,
          onNavigate: mockOnNavigate
        })
      );

      // Simulate spacebar press
      act(() => {
        const event = new KeyboardEvent('keydown', { code: 'Space' });
        document.dispatchEvent(event);
      });

      expect(speedController.pause).toHaveBeenCalledTimes(1);
      expect(mockStoreState.togglePlayback).toHaveBeenCalledTimes(1);
    });
  });

  describe('navigation functionality', () => {
    it('should handle backward navigation', () => {
      renderHook(() =>
        useGlobalKeyboardShortcuts({
          speedController,
          sessionManager,
          onNavigate: mockOnNavigate
        })
      );

      // Simulate left arrow press
      act(() => {
        const event = new KeyboardEvent('keydown', { code: 'ArrowLeft' });
        document.dispatchEvent(event);
      });

      expect(mockStoreState.setCurrentWordIndex).toHaveBeenCalledWith(5); // 10 - 5
      expect(sessionManager.saveProgress).toHaveBeenCalledWith(5);
      expect(mockOnNavigate).toHaveBeenCalledWith('backward', 5);
    });

    it('should handle forward navigation', () => {
      renderHook(() =>
        useGlobalKeyboardShortcuts({
          speedController,
          sessionManager,
          onNavigate: mockOnNavigate
        })
      );

      // Simulate right arrow press
      act(() => {
        const event = new KeyboardEvent('keydown', { code: 'ArrowRight' });
        document.dispatchEvent(event);
      });

      expect(mockStoreState.setCurrentWordIndex).toHaveBeenCalledWith(15); // 10 + 5
      expect(sessionManager.saveProgress).toHaveBeenCalledWith(15);
      expect(mockOnNavigate).toHaveBeenCalledWith('forward', 5);
    });

    it('should not navigate backward beyond start', () => {
      mockStoreState.currentWordIndex = 2;
      mockUseAppStore.mockReturnValue(mockStoreState);

      renderHook(() =>
        useGlobalKeyboardShortcuts({
          speedController,
          sessionManager,
          onNavigate: mockOnNavigate
        })
      );

      // Simulate left arrow press
      act(() => {
        const event = new KeyboardEvent('keydown', { code: 'ArrowLeft' });
        document.dispatchEvent(event);
      });

      expect(mockStoreState.setCurrentWordIndex).toHaveBeenCalledWith(0); // Max(0, 2-5)
    });

    it('should not navigate forward beyond end', () => {
      mockStoreState.currentWordIndex = 97;
      mockUseAppStore.mockReturnValue(mockStoreState);

      renderHook(() =>
        useGlobalKeyboardShortcuts({
          speedController,
          sessionManager,
          onNavigate: mockOnNavigate
        })
      );

      // Simulate right arrow press
      act(() => {
        const event = new KeyboardEvent('keydown', { code: 'ArrowRight' });
        document.dispatchEvent(event);
      });

      expect(mockStoreState.setCurrentWordIndex).toHaveBeenCalledWith(99); // Min(99, 97+5)
    });

    it('should not navigate when no text is loaded', () => {
      mockStoreState.processedText = null;
      mockUseAppStore.mockReturnValue(mockStoreState);

      renderHook(() =>
        useGlobalKeyboardShortcuts({
          speedController,
          sessionManager,
          onNavigate: mockOnNavigate
        })
      );

      // Simulate navigation
      act(() => {
        const event = new KeyboardEvent('keydown', { code: 'ArrowLeft' });
        document.dispatchEvent(event);
      });

      expect(mockStoreState.setCurrentWordIndex).not.toHaveBeenCalled();
      expect(mockOnNavigate).not.toHaveBeenCalled();
    });
  });

  describe('enable/disable controls', () => {
    it('should allow enabling and disabling keyboard shortcuts', () => {
      const { result } = renderHook(() =>
        useGlobalKeyboardShortcuts({
          speedController,
          sessionManager,
          onNavigate: mockOnNavigate
        })
      );

      expect(result.current.isKeyboardEnabled()).toBe(true);

      act(() => {
        result.current.disableKeyboardShortcuts();
      });

      expect(result.current.isKeyboardEnabled()).toBe(false);

      act(() => {
        result.current.enableKeyboardShortcuts();
      });

      expect(result.current.isKeyboardEnabled()).toBe(true);
    });
  });
});