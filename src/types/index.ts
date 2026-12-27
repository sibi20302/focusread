// Core data models for FocusRead application

export interface Word {
  text: string;
  anchorIndex: number;
  paragraphId: number;
  position: number;
}

export interface Paragraph {
  id: number;
  startWordIndex: number;
  endWordIndex: number;
  text: string;
}

export interface ProcessedText {
  words: Word[];
  paragraphs: Paragraph[];
  totalWords: number;
}

export interface Position {
  x: number;
  y: number;
}

export interface DisplayConfig {
  anchorColor: string; // '#ff0000' (red)
  textColor: string;   // '#ffffff' (white)
  backgroundColor: string; // '#000000' (black)
  fontSize: number;
  fontFamily: string;
}

export interface SpeedConfig {
  currentWPM: number;
  minWPM: number; // 150
  maxWPM: number; // 800
  defaultWPM: number; // 300
}

export interface ReadingSession {
  id: string;
  currentWordIndex: number;
  totalWords: number;
  startTime: Date;
  pausedTime?: Date;
  completedParagraphs: number[];
}

export interface UserSettings {
  preferredWPM: number;
  fontSize: number;
  autoSave: boolean;
}

export interface AppState {
  // Text and Processing
  originalText: string;
  processedText: ProcessedText | null;
  
  // Reading State
  currentWordIndex: number;
  isPlaying: boolean;
  currentSpeed: number;
  
  // UI State
  showControls: boolean;
  showParagraphSynthesis: boolean;
  currentParagraph: Paragraph | null;
  isReadingMode: boolean;
  
  // Session
  currentSession: ReadingSession | null;
  userSettings: UserSettings;
  
  // Error State
  currentError: any; // Will be FocusReadError | null, using any to avoid circular import
}