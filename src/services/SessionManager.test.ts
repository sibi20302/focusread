import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SessionManager } from './SessionManager';
import { ProcessedText, UserSettings } from '../types';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('SessionManager', () => {
  let sessionManager: SessionManager;
  let mockProcessedText: ProcessedText;

  beforeEach(() => {
    sessionManager = new SessionManager();
    localStorageMock.clear();
    
    // Create mock processed text
    mockProcessedText = {
      words: [
        { text: 'Hello', anchorIndex: 1, paragraphId: 0, position: 0 },
        { text: 'world', anchorIndex: 2, paragraphId: 0, position: 1 },
        { text: 'test', anchorIndex: 1, paragraphId: 1, position: 2 }
      ],
      paragraphs: [
        { id: 0, startWordIndex: 0, endWordIndex: 1, text: 'Hello world' },
        { id: 1, startWordIndex: 2, endWordIndex: 2, text: 'test' }
      ],
      totalWords: 3
    };
  });

  afterEach(() => {
    localStorageMock.clear();
  });

  describe('Progress Management', () => {
    it('should save and load progress correctly', () => {
      const position = 42;
      
      sessionManager.saveProgress(position);
      const loadedPosition = sessionManager.loadProgress();
      
      expect(loadedPosition).toBe(position);
    });

    it('should return 0 when no progress is saved', () => {
      const position = sessionManager.loadProgress();
      expect(position).toBe(0);
    });

    it('should handle negative positions by throwing error', () => {
      expect(() => sessionManager.saveProgress(-1)).toThrow('Position cannot be negative');
    });

    it('should return 0 for invalid progress data', () => {
      localStorageMock.setItem('focusread_progress', '{"position": "invalid"}');
      const position = sessionManager.loadProgress();
      expect(position).toBe(0);
    });

    it('should handle corrupted progress data gracefully', () => {
      localStorageMock.setItem('focusread_progress', 'invalid json');
      const position = sessionManager.loadProgress();
      expect(position).toBe(0);
    });
  });

  describe('Settings Management', () => {
    it('should save and load settings correctly', () => {
      const settings: UserSettings = {
        preferredWPM: 400,
        fontSize: 18,
        autoSave: false
      };
      
      sessionManager.saveSettings(settings);
      const loadedSettings = sessionManager.loadSettings();
      
      expect(loadedSettings).toEqual(settings);
    });

    it('should return default settings when none are saved', () => {
      const settings = sessionManager.loadSettings();
      
      expect(settings).toEqual({
        preferredWPM: 300,
        fontSize: 16,
        autoSave: true
      });
    });

    it('should validate WPM range when saving settings', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      const invalidSettings: UserSettings = {
        preferredWPM: 1000, // Invalid - too high
        fontSize: 16,
        autoSave: true
      };
      
      sessionManager.saveSettings(invalidSettings);
      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
    });

    it('should validate font size range when saving settings', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      const invalidSettings: UserSettings = {
        preferredWPM: 300,
        fontSize: 100, // Invalid - too large
        autoSave: true
      };
      
      sessionManager.saveSettings(invalidSettings);
      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
    });

    it('should merge with defaults for missing properties', () => {
      // Save partial settings data
      localStorageMock.setItem('focusread_settings', '{"preferredWPM": 500}');
      
      const settings = sessionManager.loadSettings();
      
      expect(settings).toEqual({
        preferredWPM: 500,
        fontSize: 16, // Default
        autoSave: true // Default
      });
    });

    it('should handle corrupted settings data gracefully', () => {
      localStorageMock.setItem('focusread_settings', 'invalid json');
      
      const settings = sessionManager.loadSettings();
      
      expect(settings).toEqual({
        preferredWPM: 300,
        fontSize: 16,
        autoSave: true
      });
    });
  });

  describe('Session Management', () => {
    it('should create a new session correctly', () => {
      const session = sessionManager.createSession(mockProcessedText);
      
      expect(session).toMatchObject({
        currentWordIndex: 0,
        totalWords: 3,
        completedParagraphs: []
      });
      expect(session.id).toMatch(/^session_\d+_[a-z0-9]+$/);
      expect(session.startTime).toBeInstanceOf(Date);
    });

    it('should throw error for empty text', () => {
      const emptyText: ProcessedText = {
        words: [],
        paragraphs: [],
        totalWords: 0
      };
      
      expect(() => sessionManager.createSession(emptyText)).toThrow(
        'Cannot create session for empty or invalid text'
      );
    });

    it('should save and load session correctly', () => {
      const session = sessionManager.createSession(mockProcessedText);
      
      const loadedSession = sessionManager.loadSession();
      
      expect(loadedSession).toMatchObject({
        id: session.id,
        currentWordIndex: 0,
        totalWords: 3,
        completedParagraphs: []
      });
      expect(loadedSession?.startTime).toBeInstanceOf(Date);
    });

    it('should return null when no session is saved', () => {
      const session = sessionManager.loadSession();
      expect(session).toBeNull();
    });

    it('should update session progress correctly', () => {
      const session = sessionManager.createSession(mockProcessedText);
      
      sessionManager.updateSession(session, 2, [0]);
      
      expect(session.currentWordIndex).toBe(2);
      expect(session.completedParagraphs).toEqual([0]);
      
      // Verify it was saved
      const loadedSession = sessionManager.loadSession();
      expect(loadedSession?.currentWordIndex).toBe(2);
      expect(loadedSession?.completedParagraphs).toEqual([0]);
    });

    it('should handle negative word index in updateSession', () => {
      const session = sessionManager.createSession(mockProcessedText);
      
      sessionManager.updateSession(session, -5);
      
      expect(session.currentWordIndex).toBe(0);
    });

    it('should pause and resume session correctly', () => {
      const session = sessionManager.createSession(mockProcessedText);
      
      sessionManager.pauseSession(session);
      expect(session.pausedTime).toBeInstanceOf(Date);
      
      sessionManager.resumeSession(session);
      expect(session.pausedTime).toBeUndefined();
    });
  });

  describe('Data Management', () => {
    it('should clear session data', () => {
      sessionManager.createSession(mockProcessedText);
      sessionManager.saveProgress(10);
      
      sessionManager.clearSession();
      
      expect(sessionManager.loadSession()).toBeNull();
      expect(sessionManager.loadProgress()).toBe(0);
    });

    it('should clear all data', () => {
      sessionManager.createSession(mockProcessedText);
      sessionManager.saveProgress(10);
      sessionManager.saveSettings({ preferredWPM: 400, fontSize: 18, autoSave: false });
      
      sessionManager.clearAllData();
      
      expect(sessionManager.loadSession()).toBeNull();
      expect(sessionManager.loadProgress()).toBe(0);
      expect(sessionManager.loadSettings()).toEqual({
        preferredWPM: 300,
        fontSize: 16,
        autoSave: true
      });
    });

    it('should check storage availability', () => {
      expect(sessionManager.isStorageAvailable()).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle localStorage errors gracefully', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      // Mock localStorage to throw errors
      const originalSetItem = localStorageMock.setItem;
      localStorageMock.setItem = () => {
        throw new Error('Storage quota exceeded');
      };
      
      // Should not throw, but should log warning
      sessionManager.saveProgress(10);
      sessionManager.saveSettings({ preferredWPM: 400, fontSize: 18, autoSave: false });
      
      expect(consoleSpy).toHaveBeenCalled();
      
      // Restore
      localStorageMock.setItem = originalSetItem;
      consoleSpy.mockRestore();
    });

    it('should handle localStorage read errors gracefully', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      // Mock localStorage to throw errors
      const originalGetItem = localStorageMock.getItem;
      localStorageMock.getItem = () => {
        throw new Error('Storage access denied');
      };
      
      // Should return defaults, not throw
      expect(sessionManager.loadProgress()).toBe(0);
      expect(sessionManager.loadSettings()).toEqual({
        preferredWPM: 300,
        fontSize: 16,
        autoSave: true
      });
      expect(sessionManager.loadSession()).toBeNull();
      
      expect(consoleSpy).toHaveBeenCalled();
      
      // Restore
      localStorageMock.getItem = originalGetItem;
      consoleSpy.mockRestore();
    });
  });

  describe('Edge Cases', () => {
    it('should handle session with pausedTime correctly', () => {
      const session = sessionManager.createSession(mockProcessedText);
      const pauseTime = new Date();
      session.pausedTime = pauseTime;
      
      sessionManager.saveSession(session);
      const loadedSession = sessionManager.loadSession();
      
      expect(loadedSession?.pausedTime).toBeInstanceOf(Date);
      expect(loadedSession?.pausedTime?.getTime()).toBe(pauseTime.getTime());
    });

    it('should generate unique session IDs', () => {
      const session1 = sessionManager.createSession(mockProcessedText);
      const session2 = sessionManager.createSession(mockProcessedText);
      
      expect(session1.id).not.toBe(session2.id);
    });

    it('should handle invalid session data gracefully', () => {
      localStorageMock.setItem('focusread_session', 'invalid json');
      
      const session = sessionManager.loadSession();
      expect(session).toBeNull();
    });
  });
});