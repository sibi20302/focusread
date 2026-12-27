/**
 * Data models for FocusRead application
 * 
 * This module exports the core data model classes that implement
 * the business logic for words and paragraphs in the FocusRead system.
 */

export { Word } from './Word';
export { Paragraph } from './Paragraph';
export { ProcessedText } from './ProcessedText';

// Re-export interfaces from types for backward compatibility
export type { 
  Position,
  DisplayConfig,
  SpeedConfig,
  ReadingSession,
  UserSettings,
  AppState
} from '../types';