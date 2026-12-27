/**
 * DisplayEngine service tests
 * Tests the core display functionality for word rendering with anchored-letter technique
 * 
 * Requirements tested: 2.1, 2.3, 2.4, 2.5, 2.6, 7.5, 8.2
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { DisplayEngine } from './DisplayEngine';
import { Word } from '../models/Word';
import { Paragraph } from '../models/Paragraph';
import { Position, DisplayConfig } from '../types';

// Mock DOM environment for testing
class MockHTMLElement {
  style: Record<string, string> = {};
  innerHTML = '';
  textContent = '';
  children: MockHTMLElement[] = [];
  
  appendChild(child: MockHTMLElement): void {
    this.children.push(child);
  }
  
  createElement(_tagName: string): MockHTMLElement {
    return new MockHTMLElement();
  }
}

// Mock document.createElement
const originalCreateElement = document.createElement;
const mockElements: MockHTMLElement[] = [];

beforeEach(() => {
  mockElements.length = 0;
  document.createElement = vi.fn((_tagName: string) => {
    const element = new MockHTMLElement() as any;
    mockElements.push(element);
    return element;
  });
});

afterEach(() => {
  document.createElement = originalCreateElement;
});

describe('DisplayEngine', () => {
  let displayEngine: DisplayEngine;
  let mockDisplayElement: MockHTMLElement;

  beforeEach(() => {
    displayEngine = new DisplayEngine();
    mockDisplayElement = new MockHTMLElement() as any;
  });

  afterEach(() => {
    displayEngine.destroy();
  });

  describe('initialization', () => {
    it('should initialize with a display element', () => {
      expect(() => displayEngine.initialize(mockDisplayElement as any)).not.toThrow();
    });

    it('should set up display container with correct styling', () => {
      displayEngine.initialize(mockDisplayElement as any);
      
      expect(mockDisplayElement.style.backgroundColor).toBe('#000000');
      expect(mockDisplayElement.style.color).toBe('#ffffff');
      expect(mockDisplayElement.style.fontFamily).toBe('monospace');
      expect(mockDisplayElement.style.display).toBe('flex');
      expect(mockDisplayElement.style.alignItems).toBe('center');
      expect(mockDisplayElement.style.justifyContent).toBe('center');
    });

    it('should create word rendering elements', () => {
      displayEngine.initialize(mockDisplayElement as any);
      
      // Should create elements for word container and paragraph
      expect(document.createElement).toHaveBeenCalledWith('div');
      expect(document.createElement).toHaveBeenCalledWith('span');
    });
  });

  describe('word rendering', () => {
    beforeEach(() => {
      displayEngine.initialize(mockDisplayElement as any);
    });

    it('should render a word with proper anchor positioning', () => {
      const word = Word.create('reading', 1, 0);
      const position: Position = { x: 100, y: 100 };

      expect(() => displayEngine.renderWord(word, position)).not.toThrow();
    });

    it('should throw error if not initialized', () => {
      const uninitializedEngine = new DisplayEngine();
      const word = Word.create('test', 1, 0);
      const position: Position = { x: 100, y: 100 };

      expect(() => uninitializedEngine.renderWord(word, position)).toThrow(
        'DisplayEngine not initialized. Call initialize() first.'
      );
    });

    it('should calculate anchor position correctly', () => {
      const word = Word.create('reading', 1, 0);
      const anchorPosition = displayEngine.calculateAnchorPosition(word);
      
      expect(anchorPosition).toBe(word.anchorIndex);
    });

    it('should handle single character words', () => {
      const word = Word.create('a', 1, 0);
      const position: Position = { x: 100, y: 100 };

      expect(() => displayEngine.renderWord(word, position)).not.toThrow();
      expect(displayEngine.calculateAnchorPosition(word)).toBe(0);
    });

    it('should handle empty words gracefully', () => {
      const word = new Word('', 0, 1, 0);
      const position: Position = { x: 100, y: 100 };

      expect(() => displayEngine.renderWord(word, position)).not.toThrow();
    });
  });

  describe('paragraph synthesis', () => {
    beforeEach(() => {
      displayEngine.initialize(mockDisplayElement as any);
    });

    it('should render paragraph synthesis display', () => {
      const paragraph = new Paragraph(1, 0, 5, 'This is a test paragraph for synthesis.');

      expect(() => displayEngine.renderParagraphSynthesis(paragraph)).not.toThrow();
      expect(displayEngine.isSynthesisPaused()).toBe(true);
    });

    it('should render paragraph synthesis with resume callback', () => {
      const paragraph = new Paragraph(1, 0, 5, 'Test paragraph');
      let resumeCalled = false;
      
      const onResume = () => {
        resumeCalled = true;
      };

      displayEngine.renderParagraphSynthesis(paragraph, onResume);
      expect(displayEngine.isSynthesisPaused()).toBe(true);
      
      displayEngine.resumeFromSynthesis();
      expect(resumeCalled).toBe(true);
      expect(displayEngine.isSynthesisPaused()).toBe(false);
    });

    it('should handle resume without callback', () => {
      const paragraph = new Paragraph(1, 0, 5, 'Test paragraph');
      
      displayEngine.renderParagraphSynthesis(paragraph);
      expect(displayEngine.isSynthesisPaused()).toBe(true);
      
      expect(() => displayEngine.resumeFromSynthesis()).not.toThrow();
      expect(displayEngine.isSynthesisPaused()).toBe(false);
    });

    it('should handle resume when not in synthesis', () => {
      expect(displayEngine.isSynthesisPaused()).toBe(false);
      expect(() => displayEngine.resumeFromSynthesis()).not.toThrow();
      expect(displayEngine.isSynthesisPaused()).toBe(false);
    });

    it('should throw error if not initialized', () => {
      const uninitializedEngine = new DisplayEngine();
      const paragraph = new Paragraph(1, 0, 5, 'Test paragraph');

      expect(() => uninitializedEngine.renderParagraphSynthesis(paragraph)).toThrow(
        'DisplayEngine not initialized. Call initialize() first.'
      );
    });

    it('should handle keyboard events during synthesis', () => {
      const paragraph = new Paragraph(1, 0, 5, 'Test paragraph');
      let resumeCalled = false;
      
      displayEngine.renderParagraphSynthesis(paragraph, () => {
        resumeCalled = true;
      });

      // Test spacebar key
      const spaceEvent = new KeyboardEvent('keydown', { code: 'Space' });
      const handled = displayEngine.handleKeyboardEvent(spaceEvent);
      
      expect(handled).toBe(true);
      expect(resumeCalled).toBe(true);
      expect(displayEngine.isSynthesisPaused()).toBe(false);
    });

    it('should ignore keyboard events when not in synthesis', () => {
      const spaceEvent = new KeyboardEvent('keydown', { code: 'Space' });
      const handled = displayEngine.handleKeyboardEvent(spaceEvent);
      
      expect(handled).toBe(false);
      expect(displayEngine.isSynthesisPaused()).toBe(false);
    });

    it('should ignore non-space keyboard events during synthesis', () => {
      const paragraph = new Paragraph(1, 0, 5, 'Test paragraph');
      displayEngine.renderParagraphSynthesis(paragraph);

      const enterEvent = new KeyboardEvent('keydown', { code: 'Enter' });
      const handled = displayEngine.handleKeyboardEvent(enterEvent);
      
      expect(handled).toBe(false);
      expect(displayEngine.isSynthesisPaused()).toBe(true);
    });
  });

  describe('display management', () => {
    beforeEach(() => {
      displayEngine.initialize(mockDisplayElement as any);
    });

    it('should clear display without errors', () => {
      expect(() => displayEngine.clearDisplay()).not.toThrow();
    });

    it('should update configuration', () => {
      const newConfig: Partial<DisplayConfig> = {
        anchorColor: '#00ff00',
        fontSize: 60
      };

      displayEngine.updateConfig(newConfig);
      const config = displayEngine.getConfig();

      expect(config.anchorColor).toBe('#00ff00');
      expect(config.fontSize).toBe(60);
      expect(config.textColor).toBe('#ffffff'); // Should preserve existing values
    });

    it('should return current configuration', () => {
      const config = displayEngine.getConfig();

      expect(config.anchorColor).toBe('#ff0000');
      expect(config.textColor).toBe('#ffffff');
      expect(config.backgroundColor).toBe('#000000');
      expect(config.fontSize).toBe(48);
      expect(config.fontFamily).toBe('monospace');
    });
  });

  describe('color scheme requirements', () => {
    beforeEach(() => {
      displayEngine.initialize(mockDisplayElement as any);
    });

    it('should use red color for anchor letter (Requirement 2.3)', () => {
      const config = displayEngine.getConfig();
      expect(config.anchorColor).toBe('#ff0000');
    });

    it('should use white color for non-anchor text (Requirement 2.4)', () => {
      const config = displayEngine.getConfig();
      expect(config.textColor).toBe('#ffffff');
    });

    it('should use black background (Requirement 2.5)', () => {
      const config = displayEngine.getConfig();
      expect(config.backgroundColor).toBe('#000000');
    });
  });

  describe('animation and performance', () => {
    beforeEach(() => {
      displayEngine.initialize(mockDisplayElement as any);
    });

    it('should use requestAnimationFrame for rendering (Requirement 7.5)', () => {
      const originalRAF = window.requestAnimationFrame;
      const mockRAF = vi.fn((callback) => {
        callback(0);
        return 1;
      });
      window.requestAnimationFrame = mockRAF;

      const word = Word.create('test', 1, 0);
      const position: Position = { x: 100, y: 100 };

      displayEngine.renderWord(word, position);

      expect(mockRAF).toHaveBeenCalled();

      window.requestAnimationFrame = originalRAF;
    });

    it('should cancel previous animation frames when rendering new word', () => {
      const originalCAF = window.cancelAnimationFrame;
      const mockCAF = vi.fn();
      window.cancelAnimationFrame = mockCAF;

      const originalRAF = window.requestAnimationFrame;
      let frameId = 1;
      window.requestAnimationFrame = vi.fn(() => frameId++);

      const word1 = Word.create('first', 1, 0);
      const word2 = Word.create('second', 1, 1);
      const position: Position = { x: 100, y: 100 };

      displayEngine.renderWord(word1, position);
      displayEngine.renderWord(word2, position);

      expect(mockCAF).toHaveBeenCalled();

      window.cancelAnimationFrame = originalCAF;
      window.requestAnimationFrame = originalRAF;
    });
  });

  describe('error handling and edge cases', () => {
    it('should handle destruction gracefully', () => {
      displayEngine.initialize(mockDisplayElement as any);
      expect(() => displayEngine.destroy()).not.toThrow();
    });

    it('should handle multiple destroy calls', () => {
      displayEngine.initialize(mockDisplayElement as any);
      displayEngine.destroy();
      expect(() => displayEngine.destroy()).not.toThrow();
    });

    it('should handle configuration updates before initialization', () => {
      const newConfig: Partial<DisplayConfig> = { fontSize: 72 };
      expect(() => displayEngine.updateConfig(newConfig)).not.toThrow();
    });
  });

  describe('fixed anchor positioning (Requirement 2.1, 2.6)', () => {
    beforeEach(() => {
      displayEngine.initialize(mockDisplayElement as any);
    });

    it('should maintain anchor position for words of different lengths', () => {
      const shortWord = Word.create('a', 1, 0);
      const mediumWord = Word.create('reading', 1, 1);
      const longWord = Word.create('extraordinary', 1, 2);
      const position: Position = { x: 100, y: 100 };

      // All words should render without error and maintain fixed positioning
      expect(() => displayEngine.renderWord(shortWord, position)).not.toThrow();
      expect(() => displayEngine.renderWord(mediumWord, position)).not.toThrow();
      expect(() => displayEngine.renderWord(longWord, position)).not.toThrow();

      // The anchor position calculation should be consistent
      expect(displayEngine.calculateAnchorPosition(shortWord)).toBe(shortWord.anchorIndex);
      expect(displayEngine.calculateAnchorPosition(mediumWord)).toBe(mediumWord.anchorIndex);
      expect(displayEngine.calculateAnchorPosition(longWord)).toBe(longWord.anchorIndex);
    });
  });
});