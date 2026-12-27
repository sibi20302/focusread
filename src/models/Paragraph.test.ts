import { describe, it, expect } from 'vitest';
import { Paragraph } from './Paragraph';

describe('Paragraph', () => {
  describe('constructor', () => {
    it('should create a Paragraph instance with provided properties', () => {
      const paragraph = new Paragraph(0, 5, 10, 'This is a test paragraph.');
      
      expect(paragraph.id).toBe(0);
      expect(paragraph.startWordIndex).toBe(5);
      expect(paragraph.endWordIndex).toBe(10);
      expect(paragraph.text).toBe('This is a test paragraph.');
    });
  });

  describe('getWordCount', () => {
    it('should calculate correct word count', () => {
      const paragraph = new Paragraph(0, 5, 10, 'Six words in this paragraph.');
      expect(paragraph.getWordCount()).toBe(6); // 10 - 5 + 1 = 6
    });

    it('should handle single word paragraph', () => {
      const paragraph = new Paragraph(0, 0, 0, 'Word.');
      expect(paragraph.getWordCount()).toBe(1);
    });

    it('should handle invalid range', () => {
      const paragraph = new Paragraph(0, 10, 5, 'Invalid range.');
      expect(paragraph.getWordCount()).toBe(-4); // 5 - 10 + 1 = -4
    });
  });

  describe('containsWord', () => {
    const paragraph = new Paragraph(0, 5, 10, 'Test paragraph.');

    it('should return true for words within range', () => {
      expect(paragraph.containsWord(5)).toBe(true);
      expect(paragraph.containsWord(7)).toBe(true);
      expect(paragraph.containsWord(10)).toBe(true);
    });

    it('should return false for words outside range', () => {
      expect(paragraph.containsWord(4)).toBe(false);
      expect(paragraph.containsWord(11)).toBe(false);
      expect(paragraph.containsWord(0)).toBe(false);
    });
  });

  describe('isEmpty', () => {
    it('should return true for empty paragraphs', () => {
      const emptyParagraph = new Paragraph(0, 5, 4, ''); // end < start
      expect(emptyParagraph.isEmpty()).toBe(true);
    });

    it('should return false for non-empty paragraphs', () => {
      const paragraph = new Paragraph(0, 5, 10, 'Not empty.');
      expect(paragraph.isEmpty()).toBe(false);
    });
  });

  describe('getWordRange', () => {
    it('should return correct word range tuple', () => {
      const paragraph = new Paragraph(0, 5, 10, 'Test paragraph.');
      const range = paragraph.getWordRange();
      
      expect(range).toEqual([5, 10]);
      expect(range[0]).toBe(5);
      expect(range[1]).toBe(10);
    });
  });

  describe('isFirstWord', () => {
    const paragraph = new Paragraph(0, 5, 10, 'Test paragraph.');

    it('should return true for first word', () => {
      expect(paragraph.isFirstWord(5)).toBe(true);
    });

    it('should return false for non-first words', () => {
      expect(paragraph.isFirstWord(6)).toBe(false);
      expect(paragraph.isFirstWord(10)).toBe(false);
      expect(paragraph.isFirstWord(4)).toBe(false);
    });
  });

  describe('isLastWord', () => {
    const paragraph = new Paragraph(0, 5, 10, 'Test paragraph.');

    it('should return true for last word', () => {
      expect(paragraph.isLastWord(10)).toBe(true);
    });

    it('should return false for non-last words', () => {
      expect(paragraph.isLastWord(5)).toBe(false);
      expect(paragraph.isLastWord(9)).toBe(false);
      expect(paragraph.isLastWord(11)).toBe(false);
    });
  });

  describe('getRelativeWordPosition', () => {
    const paragraph = new Paragraph(0, 5, 10, 'Test paragraph.');

    it('should return correct relative position for words in paragraph', () => {
      expect(paragraph.getRelativeWordPosition(5)).toBe(0); // first word
      expect(paragraph.getRelativeWordPosition(7)).toBe(2); // third word
      expect(paragraph.getRelativeWordPosition(10)).toBe(5); // last word
    });

    it('should return -1 for words outside paragraph', () => {
      expect(paragraph.getRelativeWordPosition(4)).toBe(-1);
      expect(paragraph.getRelativeWordPosition(11)).toBe(-1);
    });
  });

  describe('getReadingProgress', () => {
    const paragraph = new Paragraph(0, 5, 10, 'Test paragraph.'); // 6 words

    it('should return correct progress for words in paragraph', () => {
      expect(paragraph.getReadingProgress(5)).toBeCloseTo(1/6, 5); // first word: 1/6
      expect(paragraph.getReadingProgress(7)).toBeCloseTo(3/6, 5); // third word: 3/6 = 0.5
      expect(paragraph.getReadingProgress(10)).toBeCloseTo(6/6, 5); // last word: 6/6 = 1.0
    });

    it('should return -1 for words outside paragraph', () => {
      expect(paragraph.getReadingProgress(4)).toBe(-1);
      expect(paragraph.getReadingProgress(11)).toBe(-1);
    });

    it('should handle empty paragraph', () => {
      const emptyParagraph = new Paragraph(0, 5, 4, ''); // end < start = empty
      // Empty paragraphs don't contain any words, so should return -1
      expect(emptyParagraph.getReadingProgress(5)).toBe(-1);
      expect(emptyParagraph.isEmpty()).toBe(true);
    });
  });

  describe('fromText factory method', () => {
    it('should create paragraph with correct word count from text', () => {
      const paragraph = Paragraph.fromText(0, 'This is a test paragraph.', 10);
      
      expect(paragraph.id).toBe(0);
      expect(paragraph.startWordIndex).toBe(10);
      expect(paragraph.endWordIndex).toBe(14); // 10 + 5 - 1 = 14 (5 words)
      expect(paragraph.text).toBe('This is a test paragraph.');
      expect(paragraph.getWordCount()).toBe(5);
    });

    it('should handle empty text', () => {
      const paragraph = Paragraph.fromText(0, '', 10);
      
      expect(paragraph.startWordIndex).toBe(10);
      expect(paragraph.endWordIndex).toBe(9); // 10 + 0 - 1 = 9
      expect(paragraph.isEmpty()).toBe(true);
    });

    it('should handle text with only whitespace', () => {
      const paragraph = Paragraph.fromText(0, '   \n\t  ', 10);
      
      expect(paragraph.isEmpty()).toBe(true);
    });

    it('should handle single word', () => {
      const paragraph = Paragraph.fromText(0, 'Word', 5);
      
      expect(paragraph.startWordIndex).toBe(5);
      expect(paragraph.endWordIndex).toBe(5);
      expect(paragraph.getWordCount()).toBe(1);
    });
  });

  describe('toString', () => {
    it('should return a string representation of the paragraph', () => {
      const paragraph = new Paragraph(1, 5, 10, 'Test paragraph.');
      const result = paragraph.toString();
      
      expect(result).toContain('id=1');
      expect(result).toContain('words=5-10');
      expect(result).toContain('count=6');
    });
  });

  describe('clone', () => {
    it('should create a copy with same properties when no updates provided', () => {
      const original = new Paragraph(1, 5, 10, 'Test paragraph.');
      const cloned = original.clone();
      
      expect(cloned).not.toBe(original);
      expect(cloned.id).toBe(original.id);
      expect(cloned.startWordIndex).toBe(original.startWordIndex);
      expect(cloned.endWordIndex).toBe(original.endWordIndex);
      expect(cloned.text).toBe(original.text);
    });

    it('should create a copy with updated properties', () => {
      const original = new Paragraph(1, 5, 10, 'Test paragraph.');
      const cloned = original.clone({ id: 2, text: 'Updated text.' });
      
      expect(cloned.id).toBe(2);
      expect(cloned.text).toBe('Updated text.');
      expect(cloned.startWordIndex).toBe(5); // unchanged
      expect(cloned.endWordIndex).toBe(10); // unchanged
    });
  });

  describe('splitAt', () => {
    const paragraph = new Paragraph(0, 5, 10, 'This is a test paragraph.');

    it('should split paragraph at valid word index', () => {
      const result = paragraph.splitAt(7);
      
      expect(result).not.toBeNull();
      if (result) {
        const [first, second] = result;
        
        expect(first.startWordIndex).toBe(5);
        expect(first.endWordIndex).toBe(6);
        expect(second.startWordIndex).toBe(7);
        expect(second.endWordIndex).toBe(10);
      }
    });

    it('should return null when splitting at first word', () => {
      const result = paragraph.splitAt(5);
      expect(result).toBeNull();
    });

    it('should return null when splitting outside paragraph', () => {
      expect(paragraph.splitAt(4)).toBeNull();
      expect(paragraph.splitAt(11)).toBeNull();
    });
  });
});