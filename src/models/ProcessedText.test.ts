/**
 * Unit tests for ProcessedText class
 * Tests word navigation and paragraph detection capabilities
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ProcessedText } from './ProcessedText';
import { Word } from './Word';
import { Paragraph } from './Paragraph';

describe('ProcessedText', () => {
  let sampleWords: Word[];
  let sampleParagraphs: Paragraph[];
  let processedText: ProcessedText;

  beforeEach(() => {
    // Create sample data for testing
    sampleWords = [
      Word.create('Hello', 0, 0),      // index 0
      Word.create('world', 0, 1),      // index 1
      Word.create('this', 0, 2),       // index 2
      Word.create('is', 0, 3),         // index 3
      Word.create('paragraph', 0, 4),  // index 4
      Word.create('one', 0, 5),        // index 5
      Word.create('Second', 1, 6),     // index 6
      Word.create('paragraph', 1, 7),  // index 7
      Word.create('here', 1, 8),       // index 8
    ];

    sampleParagraphs = [
      new Paragraph(0, 0, 5, 'Hello world this is paragraph one'),
      new Paragraph(1, 6, 8, 'Second paragraph here')
    ];

    processedText = new ProcessedText(sampleWords, sampleParagraphs);
  });

  describe('constructor and basic properties', () => {
    it('should create ProcessedText with correct properties', () => {
      expect(processedText.words).toHaveLength(9);
      expect(processedText.paragraphs).toHaveLength(2);
      expect(processedText.totalWords).toBe(9);
    });

    it('should create defensive copies of input arrays', () => {
      const originalWords = [...sampleWords];
      const originalParagraphs = [...sampleParagraphs];
      
      // Modify original arrays
      sampleWords.push(Word.create('extra', 2, 9));
      sampleParagraphs.push(new Paragraph(2, 9, 9, 'extra'));
      
      // ProcessedText should be unchanged
      expect(processedText.words).toHaveLength(9);
      expect(processedText.paragraphs).toHaveLength(2);
      expect(processedText.words).toEqual(originalWords);
      expect(processedText.paragraphs).toEqual(originalParagraphs);
    });
  });

  describe('word navigation methods', () => {
    it('should get word at valid index', () => {
      const word = processedText.getWordAt(0);
      expect(word).not.toBeNull();
      expect(word?.text).toBe('Hello');
    });

    it('should return null for invalid index', () => {
      expect(processedText.getWordAt(-1)).toBeNull();
      expect(processedText.getWordAt(100)).toBeNull();
    });

    it('should get next word correctly', () => {
      const nextWord = processedText.getNextWord(0);
      expect(nextWord?.text).toBe('world');
    });

    it('should return null when getting next word at end', () => {
      const nextWord = processedText.getNextWord(8);
      expect(nextWord).toBeNull();
    });

    it('should get previous word correctly', () => {
      const prevWord = processedText.getPreviousWord(1);
      expect(prevWord?.text).toBe('Hello');
    });

    it('should return null when getting previous word at start', () => {
      const prevWord = processedText.getPreviousWord(0);
      expect(prevWord).toBeNull();
    });

    it('should navigate forward correctly', () => {
      expect(processedText.navigateForward(0, 1)).toBe(1);
      expect(processedText.navigateForward(0, 5)).toBe(5);
      expect(processedText.navigateForward(7, 5)).toBe(8); // Clamped to max
    });

    it('should navigate backward correctly', () => {
      expect(processedText.navigateBackward(5, 1)).toBe(4);
      expect(processedText.navigateBackward(5, 3)).toBe(2);
      expect(processedText.navigateBackward(2, 5)).toBe(0); // Clamped to min
    });
  });

  describe('paragraph detection methods', () => {
    it('should find paragraph for word correctly', () => {
      const paragraph = processedText.findParagraphForWord(2);
      expect(paragraph?.id).toBe(0);
      
      const paragraph2 = processedText.findParagraphForWord(7);
      expect(paragraph2?.id).toBe(1);
    });

    it('should return null for word not in any paragraph', () => {
      // Create a text with gaps
      const gappedWords = [Word.create('word', 0, 0)];
      const gappedParagraphs = [new Paragraph(0, 5, 10, 'test')];
      const gappedText = new ProcessedText(gappedWords, gappedParagraphs);
      
      expect(gappedText.findParagraphForWord(0)).toBeNull();
    });

    it('should get paragraph by ID correctly', () => {
      const paragraph = processedText.getParagraphById(1);
      expect(paragraph?.startWordIndex).toBe(6);
      expect(paragraph?.endWordIndex).toBe(8);
    });

    it('should detect paragraph start correctly', () => {
      expect(processedText.isAtParagraphStart(0)).toBe(true);
      expect(processedText.isAtParagraphStart(6)).toBe(true);
      expect(processedText.isAtParagraphStart(1)).toBe(false);
    });

    it('should detect paragraph end correctly', () => {
      expect(processedText.isAtParagraphEnd(5)).toBe(true);
      expect(processedText.isAtParagraphEnd(8)).toBe(true);
      expect(processedText.isAtParagraphEnd(4)).toBe(false);
    });

    it('should get next paragraph start correctly', () => {
      expect(processedText.getNextParagraphStart(2)).toBe(6);
      expect(processedText.getNextParagraphStart(7)).toBe(-1); // No next paragraph
    });

    it('should get previous paragraph start correctly', () => {
      expect(processedText.getPreviousParagraphStart(7)).toBe(0);
      expect(processedText.getPreviousParagraphStart(2)).toBe(-1); // No previous paragraph
    });

    it('should get words in paragraph correctly', () => {
      const words = processedText.getWordsInParagraph(0);
      expect(words).toHaveLength(6);
      expect(words[0].text).toBe('Hello');
      expect(words[5].text).toBe('one');
    });

    it('should return empty array for invalid paragraph ID', () => {
      const words = processedText.getWordsInParagraph(999);
      expect(words).toHaveLength(0);
    });
  });

  describe('progress tracking methods', () => {
    it('should calculate reading progress correctly', () => {
      expect(processedText.getReadingProgress(0)).toBeCloseTo(1/9);
      expect(processedText.getReadingProgress(4)).toBeCloseTo(5/9);
      expect(processedText.getReadingProgress(8)).toBeCloseTo(1);
    });

    it('should handle progress calculation for empty text', () => {
      const emptyText = ProcessedText.empty();
      expect(emptyText.getReadingProgress(0)).toBe(0);
    });

    it('should calculate paragraph progress correctly', () => {
      expect(processedText.getParagraphProgress(0)).toBeCloseTo(1/6);
      expect(processedText.getParagraphProgress(5)).toBeCloseTo(1);
      expect(processedText.getParagraphProgress(6)).toBeCloseTo(1/3);
    });
  });

  describe('utility methods', () => {
    it('should check if text is empty', () => {
      expect(processedText.isEmpty()).toBe(false);
      expect(ProcessedText.empty().isEmpty()).toBe(true);
    });

    it('should validate word indices', () => {
      expect(processedText.isValidWordIndex(0)).toBe(true);
      expect(processedText.isValidWordIndex(8)).toBe(true);
      expect(processedText.isValidWordIndex(-1)).toBe(false);
      expect(processedText.isValidWordIndex(9)).toBe(false);
    });

    it('should get first and last words', () => {
      expect(processedText.getFirstWord()?.text).toBe('Hello');
      expect(processedText.getLastWord()?.text).toBe('here');
      
      expect(ProcessedText.empty().getFirstWord()).toBeNull();
      expect(ProcessedText.empty().getLastWord()).toBeNull();
    });

    it('should find words by pattern', () => {
      const matches = processedText.findWords('paragraph');
      expect(matches).toEqual([4, 7]);
      
      const regexMatches = processedText.findWords(/^[Hh]/);
      expect(regexMatches).toEqual([0, 8]); // "Hello" and "here"
    });

    it('should generate statistics correctly', () => {
      const stats = processedText.getStatistics();
      expect(stats.totalWords).toBe(9);
      expect(stats.totalParagraphs).toBe(2);
      expect(stats.averageWordsPerParagraph).toBe(4.5);
      expect(stats.longestWord).toBe('paragraph');
      expect(stats.shortestWord).toBe('is');
    });

    it('should handle statistics for empty text', () => {
      const stats = ProcessedText.empty().getStatistics();
      expect(stats.totalWords).toBe(0);
      expect(stats.totalParagraphs).toBe(0);
      expect(stats.averageWordsPerParagraph).toBe(0);
      expect(stats.longestWord).toBe('');
      expect(stats.shortestWord).toBe('');
    });
  });

  describe('slicing and factory methods', () => {
    it('should create slice correctly', () => {
      const slice = processedText.slice(2, 5);
      expect(slice.totalWords).toBe(3);
      expect(slice.words[0].text).toBe('this');
      expect(slice.words[2].text).toBe('paragraph');
    });

    it('should create slice to end when no end index provided', () => {
      const slice = processedText.slice(6);
      expect(slice.totalWords).toBe(3);
      expect(slice.words[0].text).toBe('Second');
    });

    it('should create ProcessedText using factory method', () => {
      const created = ProcessedText.create(sampleWords, sampleParagraphs);
      expect(created.totalWords).toBe(9);
      expect(created.paragraphs).toHaveLength(2);
    });

    it('should validate paragraph ranges in factory method', () => {
      const invalidParagraphs = [new Paragraph(0, 0, 100, 'invalid')];
      expect(() => ProcessedText.create(sampleWords, invalidParagraphs))
        .toThrow('Invalid paragraph range');
    });

    it('should create empty ProcessedText', () => {
      const empty = ProcessedText.empty();
      expect(empty.isEmpty()).toBe(true);
      expect(empty.totalWords).toBe(0);
      expect(empty.paragraphs).toHaveLength(0);
    });
  });

  describe('serialization', () => {
    it('should convert to JSON correctly', () => {
      const json = processedText.toJSON();
      expect(json.words).toEqual(processedText.words);
      expect(json.paragraphs).toEqual(processedText.paragraphs);
      expect(json.totalWords).toBe(processedText.totalWords);
    });

    it('should have meaningful string representation', () => {
      const str = processedText.toString();
      expect(str).toBe('ProcessedText(words=9, paragraphs=2)');
    });
  });

  describe('edge cases', () => {
    it('should handle single word text', () => {
      const singleWord = [Word.create('hello', 0, 0)];
      const singleParagraph = [new Paragraph(0, 0, 0, 'hello')];
      const singleText = new ProcessedText(singleWord, singleParagraph);
      
      expect(singleText.totalWords).toBe(1);
      expect(singleText.getFirstWord()?.text).toBe('hello');
      expect(singleText.getLastWord()?.text).toBe('hello');
      expect(singleText.isAtParagraphStart(0)).toBe(true);
      expect(singleText.isAtParagraphEnd(0)).toBe(true);
    });

    it('should handle text with no paragraphs', () => {
      const wordsOnly = new ProcessedText(sampleWords, []);
      expect(wordsOnly.totalWords).toBe(9);
      expect(wordsOnly.paragraphs).toHaveLength(0);
      expect(wordsOnly.findParagraphForWord(0)).toBeNull();
      expect(wordsOnly.isAtParagraphStart(0)).toBe(false);
    });

    it('should handle navigation at boundaries', () => {
      // Test navigation at start
      expect(processedText.navigateBackward(0, 1)).toBe(0);
      expect(processedText.navigateBackward(0, 100)).toBe(0);
      
      // Test navigation at end
      expect(processedText.navigateForward(8, 1)).toBe(8);
      expect(processedText.navigateForward(8, 100)).toBe(8);
    });
  });
});