// SessionManager integration demo
import { SessionManager } from '../services/SessionManager';
import { ProcessedText, UserSettings } from '../types';

// Demo function to test SessionManager integration
export function sessionManagerDemo() {
  console.log('=== SessionManager Integration Demo ===');
  
  const sessionManager = new SessionManager();
  
  // Test storage availability
  console.log('Storage available:', sessionManager.isStorageAvailable());
  
  // Create mock processed text
  const mockText: ProcessedText = {
    words: [
      { text: 'Hello', anchorIndex: 1, paragraphId: 0, position: 0 },
      { text: 'world', anchorIndex: 2, paragraphId: 0, position: 1 },
      { text: 'This', anchorIndex: 1, paragraphId: 1, position: 2 },
      { text: 'is', anchorIndex: 0, paragraphId: 1, position: 3 },
      { text: 'a', anchorIndex: 0, paragraphId: 1, position: 4 },
      { text: 'test', anchorIndex: 1, paragraphId: 1, position: 5 }
    ],
    paragraphs: [
      { id: 0, startWordIndex: 0, endWordIndex: 1, text: 'Hello world' },
      { id: 1, startWordIndex: 2, endWordIndex: 5, text: 'This is a test' }
    ],
    totalWords: 6
  };
  
  // Test settings management
  console.log('\n--- Settings Management ---');
  const defaultSettings = sessionManager.loadSettings();
  console.log('Default settings:', defaultSettings);
  
  const customSettings: UserSettings = {
    preferredWPM: 450,
    fontSize: 20,
    autoSave: true
  };
  
  sessionManager.saveSettings(customSettings);
  const loadedSettings = sessionManager.loadSettings();
  console.log('Custom settings saved and loaded:', loadedSettings);
  
  // Test session creation and management
  console.log('\n--- Session Management ---');
  const session = sessionManager.createSession(mockText);
  console.log('Created session:', {
    id: session.id,
    totalWords: session.totalWords,
    currentWordIndex: session.currentWordIndex
  });
  
  // Test progress tracking
  console.log('\n--- Progress Tracking ---');
  sessionManager.updateSession(session, 3, [0]);
  console.log('Updated session to word 3, completed paragraph 0');
  
  const savedProgress = sessionManager.loadProgress();
  console.log('Saved progress:', savedProgress);
  
  // Test session pause/resume
  console.log('\n--- Pause/Resume ---');
  sessionManager.pauseSession(session);
  console.log('Session paused at:', session.pausedTime);
  
  sessionManager.resumeSession(session);
  console.log('Session resumed, pausedTime cleared:', session.pausedTime === undefined);
  
  // Test session recovery
  console.log('\n--- Session Recovery ---');
  const recoveredSession = sessionManager.loadSession();
  console.log('Recovered session:', recoveredSession ? {
    id: recoveredSession.id,
    currentWordIndex: recoveredSession.currentWordIndex,
    totalWords: recoveredSession.totalWords
  } : 'No session found');
  
  console.log('\n=== Demo Complete ===');
  
  return {
    sessionManager,
    session,
    settings: loadedSettings
  };
}

// Export for use in other demos or tests
export default sessionManagerDemo;