// Zustand store for FocusRead application state management
import { create } from 'zustand';
import { AppState, UserSettings, ProcessedText, ReadingSession, Paragraph } from '../types';
import { ErrorHandler, FocusReadError } from '../utils/errorHandler';

interface AppStore extends AppState {
  // Error state
  currentError: FocusReadError | null;
  
  // Text Processing Actions
  setOriginalText: (text: string) => void;
  setProcessedText: (text: ProcessedText | null) => void;
  resetText: () => void;
  
  // Reading Control Actions
  setCurrentSpeed: (speed: number) => void;
  setIsPlaying: (playing: boolean) => void;
  togglePlayback: () => void;
  
  // Navigation Actions
  setCurrentWordIndex: (index: number) => void;
  navigateToWord: (index: number) => void;
  navigateByWords: (count: number) => void;
  goToNextParagraph: () => void;
  goToPreviousParagraph: () => void;
  
  // Paragraph Synthesis Actions
  setShowParagraphSynthesis: (show: boolean) => void;
  setCurrentParagraph: (paragraph: Paragraph | null) => void;
  resumeFromSynthesis: () => void;
  
  // Session Management Actions
  createSession: (processedText: ProcessedText) => void;
  updateSession: (updates: Partial<ReadingSession>) => void;
  endSession: () => void;
  
  // Settings Actions
  updateUserSettings: (settings: Partial<UserSettings>) => void;
  loadUserSettings: () => void;
  saveUserSettings: () => void;
  
  // UI Actions
  setShowControls: (show: boolean) => void;
  setReadingMode: (enabled: boolean) => void;
  toggleReadingMode: () => void;
  
  // Error Handling Actions
  setError: (error: FocusReadError | null) => void;
  clearError: () => void;
  handleError: (error: Error | FocusReadError) => void;
  
  // Utility Actions
  getCurrentWord: () => string | null;
  getCurrentParagraphInfo: () => { paragraph: Paragraph; wordInParagraph: number } | null;
  getReadingProgress: () => number;
  isAtParagraphEnd: () => boolean;
}

// Default user settings
const defaultUserSettings: UserSettings = {
  preferredWPM: 300,
  fontSize: 24,
  autoSave: true,
};

// Load settings from localStorage
const loadSettingsFromStorage = (): UserSettings => {
  try {
    const stored = localStorage.getItem('focusread-settings');
    if (stored) {
      return { ...defaultUserSettings, ...JSON.parse(stored) };
    }
  } catch (error) {
    console.warn('Failed to load settings from localStorage:', error);
    ErrorHandler.getInstance().handleError(
      ErrorHandler.createStorageError('load settings', error instanceof Error ? error : new Error(String(error)))
    );
  }
  return defaultUserSettings;
};

// Save settings to localStorage
const saveSettingsToStorage = (settings: UserSettings): void => {
  try {
    localStorage.setItem('focusread-settings', JSON.stringify(settings));
  } catch (error) {
    console.warn('Failed to save settings to localStorage:', error);
    ErrorHandler.getInstance().handleError(
      ErrorHandler.createStorageError('save settings', error instanceof Error ? error : new Error(String(error)))
    );
  }
};

export const useAppStore = create<AppStore>((set, get) => ({
  // Initial state
  originalText: '',
  processedText: null,
  currentWordIndex: 0,
  isPlaying: false,
  currentSpeed: loadSettingsFromStorage().preferredWPM,
  showControls: true,
  showParagraphSynthesis: false,
  currentParagraph: null,
  currentSession: null,
  userSettings: loadSettingsFromStorage(),
  currentError: null,
  isReadingMode: false,

  // Text Processing Actions
  setOriginalText: (text: string) => set({ originalText: text }),
  
  setProcessedText: (text: ProcessedText | null) => {
    set({ 
      processedText: text,
      currentWordIndex: 0,
      showParagraphSynthesis: false,
      currentParagraph: null
    });
    
    // Create new session if text is provided
    if (text) {
      get().createSession(text);
    }
  },
  
  resetText: () => set({
    originalText: '',
    processedText: null,
    currentWordIndex: 0,
    isPlaying: false,
    showParagraphSynthesis: false,
    currentParagraph: null,
    currentSession: null
  }),

  // Reading Control Actions
  setCurrentSpeed: (speed: number) => {
    try {
      const clampedSpeed = Math.max(150, Math.min(800, speed));
      if (speed !== clampedSpeed) {
        get().handleError(ErrorHandler.createSpeedValidationError(speed));
        return;
      }
      
      set({ currentSpeed: clampedSpeed });
      
      // Update user settings
      const state = get();
      const newSettings = { ...state.userSettings, preferredWPM: clampedSpeed };
      set({ userSettings: newSettings });
      
      if (state.userSettings.autoSave) {
        saveSettingsToStorage(newSettings);
      }
    } catch (error) {
      get().handleError(error instanceof Error ? error : new Error(String(error)));
    }
  },
  
  setIsPlaying: (playing: boolean) => set({ isPlaying: playing }),
  
  togglePlayback: () => set((state) => ({ isPlaying: !state.isPlaying })),

  // Navigation Actions
  setCurrentWordIndex: (index: number) => {
    try {
      const state = get();
      if (!state.processedText) {
        get().handleError(new Error('No text loaded for navigation'));
        return;
      }
      
      if (index < 0 || index >= state.processedText.totalWords) {
        get().handleError(ErrorHandler.createNavigationError(index, state.processedText.totalWords));
        return;
      }
      
      set({ currentWordIndex: index });
      
      // Update session
      if (state.currentSession) {
        get().updateSession({ currentWordIndex: index });
      }
      
      // Check if we're at a paragraph end
      if (get().isAtParagraphEnd()) {
        const paragraphInfo = get().getCurrentParagraphInfo();
        if (paragraphInfo) {
          set({ 
            showParagraphSynthesis: true,
            currentParagraph: paragraphInfo.paragraph,
            isPlaying: false
          });
        }
      }
    } catch (error) {
      get().handleError(error instanceof Error ? error : new Error(String(error)));
    }
  },
  
  navigateToWord: (index: number) => {
    get().setCurrentWordIndex(index);
  },
  
  navigateByWords: (count: number) => {
    const state = get();
    const newIndex = state.currentWordIndex + count;
    get().setCurrentWordIndex(newIndex);
  },
  
  goToNextParagraph: () => {
    const state = get();
    if (!state.processedText) return;
    
    const currentParagraphInfo = get().getCurrentParagraphInfo();
    if (currentParagraphInfo) {
      const currentParagraphIndex = state.processedText.paragraphs.findIndex(
        p => p.id === currentParagraphInfo.paragraph.id
      );
      
      if (currentParagraphIndex < state.processedText.paragraphs.length - 1) {
        const nextParagraph = state.processedText.paragraphs[currentParagraphIndex + 1];
        get().setCurrentWordIndex(nextParagraph.startWordIndex);
      }
    }
  },
  
  goToPreviousParagraph: () => {
    const state = get();
    if (!state.processedText) return;
    
    const currentParagraphInfo = get().getCurrentParagraphInfo();
    if (currentParagraphInfo) {
      const currentParagraphIndex = state.processedText.paragraphs.findIndex(
        p => p.id === currentParagraphInfo.paragraph.id
      );
      
      if (currentParagraphIndex > 0) {
        const previousParagraph = state.processedText.paragraphs[currentParagraphIndex - 1];
        get().setCurrentWordIndex(previousParagraph.startWordIndex);
      }
    }
  },

  // Paragraph Synthesis Actions
  setShowParagraphSynthesis: (show: boolean) => set({ showParagraphSynthesis: show }),
  
  setCurrentParagraph: (paragraph: Paragraph | null) => set({ currentParagraph: paragraph }),
  
  resumeFromSynthesis: () => {
    set({ 
      showParagraphSynthesis: false,
      currentParagraph: null
    });
    
    // Move to next paragraph
    get().goToNextParagraph();
  },

  // Session Management Actions
  createSession: (processedText: ProcessedText) => {
    const session: ReadingSession = {
      id: `session-${Date.now()}`,
      currentWordIndex: 0,
      totalWords: processedText.totalWords,
      startTime: new Date(),
      completedParagraphs: []
    };
    
    set({ currentSession: session });
  },
  
  updateSession: (updates: Partial<ReadingSession>) => {
    const state = get();
    if (state.currentSession) {
      set({
        currentSession: { ...state.currentSession, ...updates }
      });
    }
  },
  
  endSession: () => {
    const state = get();
    if (state.currentSession) {
      get().updateSession({ pausedTime: new Date() });
    }
    set({ currentSession: null });
  },

  // Settings Actions
  updateUserSettings: (settings: Partial<UserSettings>) => {
    const state = get();
    const newSettings = { ...state.userSettings, ...settings };
    set({ userSettings: newSettings });
    
    if (newSettings.autoSave) {
      saveSettingsToStorage(newSettings);
    }
  },
  
  loadUserSettings: () => {
    const settings = loadSettingsFromStorage();
    set({ 
      userSettings: settings,
      currentSpeed: settings.preferredWPM
    });
  },
  
  saveUserSettings: () => {
    const state = get();
    saveSettingsToStorage(state.userSettings);
  },

  // UI Actions
  setShowControls: (show: boolean) => set({ showControls: show }),

  setReadingMode: (enabled: boolean) => set({ isReadingMode: enabled }),
  
  toggleReadingMode: () => set((state) => ({ isReadingMode: !state.isReadingMode })),

  // Error Handling Actions
  setError: (error: FocusReadError | null) => set({ currentError: error }),
  
  clearError: () => set({ currentError: null }),
  
  handleError: (error: Error | FocusReadError) => {
    const focusReadError = ErrorHandler.getInstance().handleError(error);
    set({ currentError: focusReadError });
  },

  // Utility Actions
  getCurrentWord: () => {
    const state = get();
    if (!state.processedText || state.currentWordIndex >= state.processedText.words.length) {
      return null;
    }
    return state.processedText.words[state.currentWordIndex].text;
  },
  
  getCurrentParagraphInfo: () => {
    const state = get();
    if (!state.processedText) return null;
    
    const currentParagraph = state.processedText.paragraphs.find(
      p => state.currentWordIndex >= p.startWordIndex && state.currentWordIndex <= p.endWordIndex
    );
    
    if (!currentParagraph) return null;
    
    return {
      paragraph: currentParagraph,
      wordInParagraph: state.currentWordIndex - currentParagraph.startWordIndex
    };
  },
  
  getReadingProgress: () => {
    const state = get();
    if (!state.processedText || state.processedText.totalWords === 0) return 0;
    return (state.currentWordIndex / state.processedText.totalWords) * 100;
  },
  
  isAtParagraphEnd: () => {
    const state = get();
    if (!state.processedText) return false;
    
    const paragraphInfo = get().getCurrentParagraphInfo();
    if (!paragraphInfo) return false;
    
    return state.currentWordIndex === paragraphInfo.paragraph.endWordIndex;
  }
}));