/**
 * Integration tests for ProcessedText with TextProcessor
 * Verifies that ProcessedText works correctly with real text processing
 */

import { describe, it, expect } from 'vitest';
import { TextProcessor } from '../services/TextProcessor';
import { ProcessedText } from './ProcessedText';

describe('ProcessedText Integration', () => {
  const processor = new TextProcessor();

  describe('integration with TextProcessor', () => {
    it('should work with simple text processing', () => {
      const input = 'Hello world! This is a test.';
      const result = processor.processText(input);
      
      // Verify it's a ProcessedText instance
      expect(result).toBeInstanceOf(ProcessedText);
      
      // Test navigation methods
      expect(result.getWordAt(0)?.text).toBe('Hello');
      expect(result.getNextWord(0)?.text).toBe('world');
      expect(result.getPreviousWord(1)?.text).toBe('Hello');
      
      // Test paragraph detection
      expect(result.isAtParagraphStart(0)).toBe(true);
      expect(result.isAtParagraphEnd(result.totalWords - 1)).toBe(true);
    });

    it('should handle multi-paragraph text correctly', () => {
      const input = 'First paragraph with multiple words.\n\nSecond paragraph here.\n\nThird paragraph content.';
      const result = processor.processText(input);
      
      expect(result).toBeInstanceOf(ProcessedText);
      expect(result.paragraphs).toHaveLength(3);
      
      // Test paragraph navigation
      const firstParagraphWords = result.getWordsInParagraph(0);
      expect(firstParagraphWords).toHaveLength(5); // "First paragraph with multiple words"
      
      const secondParagraphWords = result.getWordsInParagraph(1);
      expect(secondParagraphWords).toHaveLength(3); // "Second paragraph here"
      
      // Test paragraph boundary detection
      expect(result.isAtParagraphStart(0)).toBe(true);
      expect(result.isAtParagraphEnd(4)).toBe(true); // End of first paragraph
      expect(result.isAtParagraphStart(5)).toBe(true); // Start of second paragraph
    });

    it('should provide accurate reading progress', () => {
      const input = 'One two three four five six seven eight nine ten';
      const result = processor.processText(input);
      
      expect(result.totalWords).toBe(10);
      expect(result.getReadingProgress(0)).toBeCloseTo(0.1); // 1/10
      expect(result.getReadingProgress(4)).toBeCloseTo(0.5); // 5/10
      expect(result.getReadingProgress(9)).toBeCloseTo(1.0); // 10/10
    });

    it('should handle navigation at boundaries correctly', () => {
      const input = 'Start middle end';
      const result = processor.processText(input);
      
      // Test forward navigation at end
      expect(result.navigateForward(2, 5)).toBe(2); // Clamped to last word
      
      // Test backward navigation at start
      expect(result.navigateBackward(0, 5)).toBe(0); // Clamped to first word
      
      // Test normal navigation
      expect(result.navigateForward(0, 1)).toBe(1);
      expect(result.navigateBackward(2, 1)).toBe(1);
    });

    it('should find words correctly', () => {
      const input = 'The quick brown fox jumps over the lazy dog';
      const result = processor.processText(input);
      
      const theMatches = result.findWords('the');
      expect(theMatches).toHaveLength(2); // "The" and "the"
      
      const quickMatches = result.findWords(/^qu/);
      expect(quickMatches).toHaveLength(1); // "quick"
    });

    it('should provide useful statistics', () => {
      const input = 'Short text with some longer words like extraordinary';
      const result = processor.processText(input);
      
      const stats = result.getStatistics();
      expect(stats.totalWords).toBe(8);
      expect(stats.totalParagraphs).toBe(1);
      expect(stats.longestWord).toBe('extraordinary');
      expect(stats.shortestWord).toHaveLength(4); // 'text' and 'with' tie
    });

    it('should handle slicing correctly', () => {
      const input = 'One two three four five six seven eight nine ten';
      const result = processor.processText(input);
      
      const slice = result.slice(2, 6); // "three four five six"
      expect(slice.totalWords).toBe(4);
      expect(slice.getWordAt(0)?.text).toBe('three');
      expect(slice.getWordAt(3)?.text).toBe('six');
    });

    it('should handle empty and edge cases', () => {
      // Empty text
      const emptyResult = processor.processText('');
      expect(emptyResult).toBeInstanceOf(ProcessedText);
      expect(emptyResult.isEmpty()).toBe(true);
      expect(emptyResult.getFirstWord()).toBeNull();
      expect(emptyResult.getLastWord()).toBeNull();
      
      // Single word
      const singleResult = processor.processText('Hello');
      expect(singleResult.totalWords).toBe(1);
      expect(singleResult.getFirstWord()?.text).toBe('Hello');
      expect(singleResult.getLastWord()?.text).toBe('Hello');
      expect(singleResult.isAtParagraphStart(0)).toBe(true);
      expect(singleResult.isAtParagraphEnd(0)).toBe(true);
    });

    it('should maintain consistency between words and paragraphs', () => {
      const input = 'First paragraph.\n\nSecond paragraph with more words.\n\nThird.';
      const result = processor.processText(input);
      
      // Verify all words belong to a paragraph
      for (let i = 0; i < result.totalWords; i++) {
        const paragraph = result.findParagraphForWord(i);
        expect(paragraph).not.toBeNull();
        expect(paragraph!.containsWord(i)).toBe(true);
      }
      
      // Verify paragraph word ranges are correct
      result.paragraphs.forEach(paragraph => {
        expect(paragraph.startWordIndex).toBeGreaterThanOrEqual(0);
        expect(paragraph.endWordIndex).toBeLessThan(result.totalWords);
        expect(paragraph.startWordIndex).toBeLessThanOrEqual(paragraph.endWordIndex);
      });
    });

    it('should handle file processing integration', async () => {
      // Create a mock file
      const content = 'File content here.\n\nSecond paragraph in file.';
      const blob = new Blob([content], { type: 'text/plain' });
      const file = new File([blob], 'test.txt', { type: 'text/plain' });
      
      const result = await processor.processFile(file);
      
      expect(result).toBeInstanceOf(ProcessedText);
      expect(result.totalWords).toBe(7);
      expect(result.paragraphs).toHaveLength(2);
      
      // Test that all ProcessedText methods work with file-processed content
      expect(result.getWordAt(0)?.text).toBe('File');
      expect(result.isAtParagraphStart(0)).toBe(true);
      expect(result.findParagraphForWord(0)?.id).toBe(0);
    });
  });
});