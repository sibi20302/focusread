// SessionManager service - handles reading session persistence and user settings
import { ReadingSession, UserSettings, ProcessedText } from '../types';

export class SessionManager {
  private static readonly STORAGE_KEYS = {
    PROGRESS: 'focusread_progress',
    SETTINGS: 'focusread_settings',
    SESSION: 'focusread_session'
  } as const;

  private static readonly DEFAULT_SETTINGS: UserSettings = {
    preferredWPM: 300,
    fontSize: 16,
    autoSave: true
  };

  /**
   * Save current reading progress to local storage
   * @param position Current word index in the reading session
   */
  saveProgress(position: number): void {
    if (position < 0) {
      throw new Error('Position cannot be negative');
    }
    
    try {
      localStorage.setItem(
        SessionManager.STORAGE_KEYS.PROGRESS, 
        JSON.stringify({ position, timestamp: new Date().toISOString() })
      );
    } catch (error) {
      console.warn('Failed to save progress to local storage:', error);
      // Gracefully handle storage errors - don't throw to avoid breaking the app
    }
  }

  /**
   * Load saved reading progress from local storage
   * @returns Last saved word position, or 0 if no progress found
   */
  loadProgress(): number {
    try {
      const saved = localStorage.getItem(SessionManager.STORAGE_KEYS.PROGRESS);
      if (!saved) {
        return 0;
      }

      const parsed = JSON.parse(saved);
      const position = parsed.position;
      
      if (typeof position !== 'number' || position < 0) {
        console.warn('Invalid progress data found, starting from beginning');
        return 0;
      }

      return position;
    } catch (error) {
      console.warn('Failed to load progress from local storage:', error);
      return 0;
    }
  }

  /**
   * Save user settings to local storage
   * @param settings User preferences to persist
   */
  saveSettings(settings: UserSettings): void {
    try {
      // Validate settings before saving
      if (settings.preferredWPM < 150 || settings.preferredWPM > 800) {
        throw new Error('WPM must be between 150 and 800');
      }
      
      if (settings.fontSize < 8 || settings.fontSize > 72) {
        throw new Error('Font size must be between 8 and 72');
      }

      localStorage.setItem(
        SessionManager.STORAGE_KEYS.SETTINGS, 
        JSON.stringify({
          ...settings,
          timestamp: new Date().toISOString()
        })
      );
    } catch (error) {
      console.warn('Failed to save settings to local storage:', error);
      // Gracefully handle storage errors - don't throw to avoid breaking the app
    }
  }

  /**
   * Load user settings from local storage
   * @returns Saved user settings, or default settings if none found
   */
  loadSettings(): UserSettings {
    try {
      const saved = localStorage.getItem(SessionManager.STORAGE_KEYS.SETTINGS);
      if (!saved) {
        return { ...SessionManager.DEFAULT_SETTINGS };
      }

      const parsed = JSON.parse(saved);
      
      // Validate loaded settings and merge with defaults for missing properties
      const settings: UserSettings = {
        preferredWPM: this.validateWPM(parsed.preferredWPM) ? parsed.preferredWPM : SessionManager.DEFAULT_SETTINGS.preferredWPM,
        fontSize: this.validateFontSize(parsed.fontSize) ? parsed.fontSize : SessionManager.DEFAULT_SETTINGS.fontSize,
        autoSave: typeof parsed.autoSave === 'boolean' ? parsed.autoSave : SessionManager.DEFAULT_SETTINGS.autoSave
      };

      return settings;
    } catch (error) {
      console.warn('Failed to load settings from local storage:', error);
      return { ...SessionManager.DEFAULT_SETTINGS };
    }
  }

  /**
   * Create a new reading session for the given text
   * @param text Processed text to create session for
   * @returns New reading session object
   */
  createSession(text: ProcessedText): ReadingSession {
    if (!text || !text.words || text.words.length === 0) {
      throw new Error('Cannot create session for empty or invalid text');
    }

    const session: ReadingSession = {
      id: this.generateSessionId(),
      currentWordIndex: 0,
      totalWords: text.totalWords,
      startTime: new Date(),
      completedParagraphs: []
    };

    // Save the session to local storage for recovery
    this.saveSession(session);
    
    return session;
  }

  /**
   * Save current session to local storage for recovery
   * @param session Reading session to save
   */
  saveSession(session: ReadingSession): void {
    try {
      localStorage.setItem(
        SessionManager.STORAGE_KEYS.SESSION,
        JSON.stringify({
          ...session,
          startTime: session.startTime.toISOString(),
          pausedTime: session.pausedTime?.toISOString()
        })
      );
    } catch (error) {
      console.warn('Failed to save session to local storage:', error);
    }
  }

  /**
   * Load saved session from local storage for recovery
   * @returns Saved session or null if none found
   */
  loadSession(): ReadingSession | null {
    try {
      const saved = localStorage.getItem(SessionManager.STORAGE_KEYS.SESSION);
      if (!saved) {
        return null;
      }

      const parsed = JSON.parse(saved);
      
      // Reconstruct dates from ISO strings
      const session: ReadingSession = {
        ...parsed,
        startTime: new Date(parsed.startTime),
        pausedTime: parsed.pausedTime ? new Date(parsed.pausedTime) : undefined
      };

      return session;
    } catch (error) {
      console.warn('Failed to load session from local storage:', error);
      return null;
    }
  }

  /**
   * Update session progress and save to storage
   * @param session Session to update
   * @param wordIndex Current word position
   * @param completedParagraphs Array of completed paragraph IDs
   */
  updateSession(session: ReadingSession, wordIndex: number, completedParagraphs: number[] = []): void {
    const clampedIndex = Math.max(0, wordIndex);
    session.currentWordIndex = clampedIndex;
    session.completedParagraphs = [...completedParagraphs];
    
    // Save updated session
    this.saveSession(session);
    
    // Also save progress separately for quick access (only if valid)
    this.saveProgress(clampedIndex);
  }

  /**
   * Mark session as paused
   * @param session Session to pause
   */
  pauseSession(session: ReadingSession): void {
    session.pausedTime = new Date();
    this.saveSession(session);
  }

  /**
   * Resume a paused session
   * @param session Session to resume
   */
  resumeSession(session: ReadingSession): void {
    session.pausedTime = undefined;
    this.saveSession(session);
  }

  /**
   * Clear all stored session data
   */
  clearSession(): void {
    try {
      localStorage.removeItem(SessionManager.STORAGE_KEYS.SESSION);
      localStorage.removeItem(SessionManager.STORAGE_KEYS.PROGRESS);
    } catch (error) {
      console.warn('Failed to clear session data:', error);
    }
  }

  /**
   * Clear all stored data (settings, progress, session)
   */
  clearAllData(): void {
    try {
      Object.values(SessionManager.STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
      });
    } catch (error) {
      console.warn('Failed to clear all data:', error);
    }
  }

  /**
   * Check if local storage is available and working
   * @returns True if local storage is available
   */
  isStorageAvailable(): boolean {
    try {
      const testKey = 'focusread_storage_test';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Generate a unique session ID
   * @returns Unique session identifier
   */
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Validate WPM value
   * @param wpm WPM value to validate
   * @returns True if valid
   */
  private validateWPM(wpm: any): boolean {
    return typeof wpm === 'number' && wpm >= 150 && wpm <= 800;
  }

  /**
   * Validate font size value
   * @param fontSize Font size to validate
   * @returns True if valid
   */
  private validateFontSize(fontSize: any): boolean {
    return typeof fontSize === 'number' && fontSize >= 8 && fontSize <= 72;
  }
}