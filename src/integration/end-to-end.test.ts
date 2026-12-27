/**
 * End-to-end integration tests for FocusRead application
 * Tests the complete workflow from text input to reading display
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { TextProcessor } from '../services/TextProcessor';
import { SpeedController } from '../services/SpeedController';
import { SessionManager } from '../services/SessionManager';
import { DisplayEngine } from '../services/DisplayEngine';
import { ErrorHandler } from '../utils/errorHandler';

describe('FocusRead End-to-End Integration', () => {
  let textProcessor: TextProcessor;
  let speedController: SpeedController;
  let sessionManager: SessionManager;
  let displayEngine: DisplayEngine;

  beforeEach(() => {
    textProcessor = new TextProcessor();
    speedController = new SpeedController();
    sessionManager = new SessionManager();
    displayEngine = new DisplayEngine();
  });

  describe('Complete Reading Workflow', () => {
    it('should process text and prepare for reading', () => {
      // Test text processing
      const inputText = 'This is a test paragraph for speed reading. It contains multiple sentences to test paragraph detection.';
      const processedText = textProcessor.processText(inputText);

      expect(processedText).toBeDefined();
      expect(processedText.words.length).toBeGreaterThan(0);
      expect(processedText.paragraphs.length).toBe(1);
      expect(processedText.totalWords).toBe(processedText.words.length);

      // Verify anchor positions are calculated
      processedText.words.forEach(word => {
        expect(word.anchorIndex).toBeGreaterThanOrEqual(0);
        expect(word.anchorIndex).toBeLessThan(word.text.length);
      });
    });

    it('should handle speed control throughout reading session', () => {
      // Test speed controller
      expect(speedController.getCurrentSpeed()).toBe(300); // Default WPM

      // Test speed changes
      speedController.setSpeed(450);
      expect(speedController.getCurrentSpeed()).toBe(450);
      expect(speedController.getInterval()).toBe(Math.round(60000 / 450));

      // Test playback controls
      expect(speedController.isPlaying()).toBe(false);
      speedController.play();
      expect(speedController.isPlaying()).toBe(true);
      speedController.pause();
      expect(speedController.isPlaying()).toBe(false);
    });

    it('should manage reading sessions with persistence', () => {
      // Test session management
      const testText = textProcessor.processText('Test session management functionality.');
      const session = sessionManager.createSession(testText);

      expect(session).toBeDefined();
      expect(session.totalWords).toBe(testText.totalWords);
      expect(session.currentWordIndex).toBe(0);

      // Test progress tracking
      sessionManager.saveProgress(5);
      const loadedProgress = sessionManager.loadProgress();
      expect(loadedProgress).toBe(5);

      // Test settings persistence
      const testSettings = { preferredWPM: 500, fontSize: 32, autoSave: true };
      sessionManager.saveSettings(testSettings);
      const loadedSettings = sessionManager.loadSettings();
      expect(loadedSettings.preferredWPM).toBe(500);
      expect(loadedSettings.fontSize).toBe(32);
    });

    it('should handle display engine initialization and rendering', () => {
      // Create a mock DOM element
      const mockElement = {
        style: {},
        innerHTML: '',
        appendChild: () => {},
        addEventListener: () => {},
        removeEventListener: () => {}
      } as any;

      // Test display engine initialization
      expect(() => displayEngine.initialize(mockElement)).not.toThrow();

      // Test word rendering
      const testWord = {
        text: 'testing',
        anchorIndex: 2,
        paragraphId: 0,
        position: 0,
        getAnchorLetter: () => 's',
        getPreAnchor: () => 'te',
        getPostAnchor: () => 'ting'
      };

      expect(() => displayEngine.renderWord(testWord)).not.toThrow();

      // Test configuration updates
      const newConfig = { fontSize: 64, anchorColor: '#ff0000' };
      expect(() => displayEngine.updateConfig(newConfig)).not.toThrow();
      
      const config = displayEngine.getConfig();
      expect(config.fontSize).toBe(64);
      expect(config.anchorColor).toBe('#ff0000');
    });

    it('should integrate all components for complete reading flow', () => {
      // Complete integration test
      const inputText = 'First paragraph with multiple words.\n\nSecond paragraph for testing synthesis stops.';
      
      // 1. Process text
      const processedText = textProcessor.processText(inputText);
      expect(processedText.paragraphs.length).toBe(2);

      // 2. Set up speed controller
      speedController.setSpeed(600); // Fast reading for testing
      expect(speedController.getCurrentSpeed()).toBe(600);

      // 3. Create session
      const session = sessionManager.createSession(processedText);
      expect(session.totalWords).toBe(processedText.totalWords);

      // 4. Simulate reading progression
      let currentWordIndex = 0;
      const firstParagraph = processedText.paragraphs[0];
      
      // Read through first paragraph
      while (currentWordIndex <= firstParagraph.endWordIndex) {
        const currentWord = processedText.words[currentWordIndex];
        expect(currentWord).toBeDefined();
        expect(currentWord.paragraphId).toBe(firstParagraph.id);
        currentWordIndex++;
      }

      // Should be at paragraph synthesis point
      expect(currentWordIndex - 1).toBe(firstParagraph.endWordIndex);

      // 5. Test paragraph synthesis
      const mockElement = { style: {}, innerHTML: '', appendChild: () => {} } as any;
      displayEngine.initialize(mockElement);
      
      expect(() => displayEngine.renderParagraphSynthesis(firstParagraph)).not.toThrow();
      expect(displayEngine.isSynthesisPaused()).toBe(true);

      // Resume from synthesis
      displayEngine.resumeFromSynthesis();
      expect(displayEngine.isSynthesisPaused()).toBe(false);

      // 6. Continue to second paragraph
      const secondParagraph = processedText.paragraphs[1];
      currentWordIndex = secondParagraph.startWordIndex;
      const secondParagraphWord = processedText.words[currentWordIndex];
      expect(secondParagraphWord.paragraphId).toBe(secondParagraph.id);
    });
  });

  describe('Error Handling Integration', () => {
    it('should handle errors gracefully throughout the application', () => {
      // Test error handling in text processing
      expect(() => textProcessor.processText('')).toThrow();

      // Test error handling in speed control
      expect(() => speedController.setSpeed(50)).toThrow(); // Below minimum
      expect(() => speedController.setSpeed(1000)).toThrow(); // Above maximum

      // Test error handling in display engine
      const testWord = {
        text: 'test',
        anchorIndex: 1,
        paragraphId: 0,
        position: 0,
        getAnchorLetter: () => 'e',
        getPreAnchor: () => 't',
        getPostAnchor: () => 'st'
      };

      // Should throw when not initialized
      expect(() => displayEngine.renderWord(testWord)).toThrow();
    });

    it('should create appropriate error types for different scenarios', () => {
      const textError = ErrorHandler.createTextProcessingError(new Error('Invalid input'));
      expect(textError.code).toBe('TEXT_PROCESSING_ERROR');
      expect(textError.severity).toBe('medium');
      expect(textError.recoverable).toBe(true);

      const speedError = ErrorHandler.createSpeedValidationError(50);
      expect(speedError.code).toBe('SPEED_VALIDATION_ERROR');
      expect(speedError.context?.invalidWPM).toBe(50);

      const storageError = ErrorHandler.createStorageError('save', new Error('Quota exceeded'));
      expect(storageError.code).toBe('STORAGE_ERROR');
      expect(storageError.userMessage).toContain('settings');
    });
  });

  describe('Performance Integration', () => {
    it('should handle large documents efficiently', () => {
      // Create a large document
      const largeText = Array(1000).fill('This is a test sentence with multiple words.').join(' ');
      
      const startTime = performance.now();
      const processedText = textProcessor.processText(largeText);
      const processingTime = performance.now() - startTime;

      // Should process within reasonable time (2 seconds as per requirements)
      expect(processingTime).toBeLessThan(2000);
      expect(processedText.totalWords).toBeGreaterThan(5000);
      expect(processedText.words.length).toBe(processedText.totalWords);
    });

    it('should calculate timing intervals correctly for high speeds', () => {
      // Test high-speed timing
      speedController.setSpeed(800); // Maximum WPM
      const interval = speedController.getInterval();
      
      // At 800 WPM, interval should be 75ms per word
      expect(interval).toBe(75);
      
      // Verify timing precision
      expect(interval).toBeGreaterThan(0);
      expect(interval).toBeLessThan(1000); // Should be sub-second
    });
  });
});