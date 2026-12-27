import { describe, it, expect } from 'vitest';
import { Word } from './Word';

describe('Word', () => {
  describe('constructor', () => {
    it('should create a Word instance with provided properties', () => {
      const word = new Word('hello', 2, 0, 5);
      
      expect(word.text).toBe('hello');
      expect(word.anchorIndex).toBe(2);
      expect(word.paragraphId).toBe(0);
      expect(word.position).toBe(5);
    });
  });

  describe('calculateAnchorIndex', () => {
    it('should return 0 for single character words', () => {
      expect(Word.calculateAnchorIndex('a')).toBe(0);
      expect(Word.calculateAnchorIndex('I')).toBe(0);
    });

    it('should return 1 for words with 2-3 characters', () => {
      expect(Word.calculateAnchorIndex('to')).toBe(1);
      expect(Word.calculateAnchorIndex('the')).toBe(1);
      expect(Word.calculateAnchorIndex('and')).toBe(1);
    });

    it('should calculate 35% position for longer words', () => {
      // 4 chars: 35% of 4 = 1.4, rounded = 1
      expect(Word.calculateAnchorIndex('word')).toBe(1);
      
      // 5 chars: 35% of 5 = 1.75, rounded = 2
      expect(Word.calculateAnchorIndex('hello')).toBe(2);
      
      // 6 chars: 35% of 6 = 2.1, rounded = 2
      expect(Word.calculateAnchorIndex('anchor')).toBe(2);
      
      // 10 chars: 35% of 10 = 3.5, rounded = 4
      expect(Word.calculateAnchorIndex('javascript')).toBe(4);
    });

    it('should handle empty string', () => {
      expect(Word.calculateAnchorIndex('')).toBe(0);
    });
  });

  describe('create factory method', () => {
    it('should create Word with calculated anchor index', () => {
      const word = Word.create('hello', 0, 5);
      
      expect(word.text).toBe('hello');
      expect(word.anchorIndex).toBe(2); // 35% of 5 = 1.75, rounded = 2
      expect(word.paragraphId).toBe(0);
      expect(word.position).toBe(5);
    });
  });

  describe('getAnchorLetter', () => {
    it('should return the correct anchor letter', () => {
      const word = new Word('hello', 2, 0, 0);
      expect(word.getAnchorLetter()).toBe('l');
    });

    it('should return first letter if anchor index is out of bounds', () => {
      const word = new Word('hi', 5, 0, 0);
      expect(word.getAnchorLetter()).toBe('h');
    });

    it('should handle empty text', () => {
      const word = new Word('', 0, 0, 0);
      expect(word.getAnchorLetter()).toBe('');
    });
  });

  describe('getPreAnchor', () => {
    it('should return text before anchor letter', () => {
      const word = new Word('hello', 2, 0, 0);
      expect(word.getPreAnchor()).toBe('he');
    });

    it('should return empty string if anchor is at start', () => {
      const word = new Word('hello', 0, 0, 0);
      expect(word.getPreAnchor()).toBe('');
    });

    it('should return empty string if anchor index is negative', () => {
      const word = new Word('hello', -1, 0, 0);
      expect(word.getPreAnchor()).toBe('');
    });
  });

  describe('getPostAnchor', () => {
    it('should return text after anchor letter', () => {
      const word = new Word('hello', 2, 0, 0);
      expect(word.getPostAnchor()).toBe('lo');
    });

    it('should return empty string if anchor is at end', () => {
      const word = new Word('hello', 4, 0, 0);
      expect(word.getPostAnchor()).toBe('');
    });

    it('should return empty string if anchor index is beyond end', () => {
      const word = new Word('hello', 10, 0, 0);
      expect(word.getPostAnchor()).toBe('');
    });
  });

  describe('getLength', () => {
    it('should return the length of the word text', () => {
      expect(new Word('hello', 2, 0, 0).getLength()).toBe(5);
      expect(new Word('a', 0, 0, 0).getLength()).toBe(1);
      expect(new Word('', 0, 0, 0).getLength()).toBe(0);
    });
  });

  describe('isValid', () => {
    it('should return true for non-empty words', () => {
      expect(new Word('hello', 2, 0, 0).isValid()).toBe(true);
      expect(new Word('a', 0, 0, 0).isValid()).toBe(true);
    });

    it('should return false for empty words', () => {
      expect(new Word('', 0, 0, 0).isValid()).toBe(false);
    });
  });

  describe('toString', () => {
    it('should return a string representation of the word', () => {
      const word = new Word('hello', 2, 1, 5);
      const result = word.toString();
      
      expect(result).toContain('hello');
      expect(result).toContain('anchor=2');
      expect(result).toContain('para=1');
      expect(result).toContain('pos=5');
    });
  });

  describe('clone', () => {
    it('should create a copy with same properties when no updates provided', () => {
      const original = new Word('hello', 2, 1, 5);
      const cloned = original.clone();
      
      expect(cloned).not.toBe(original);
      expect(cloned.text).toBe(original.text);
      expect(cloned.anchorIndex).toBe(original.anchorIndex);
      expect(cloned.paragraphId).toBe(original.paragraphId);
      expect(cloned.position).toBe(original.position);
    });

    it('should create a copy with updated properties', () => {
      const original = new Word('hello', 2, 1, 5);
      const cloned = original.clone({ text: 'world', position: 10 });
      
      expect(cloned.text).toBe('world');
      expect(cloned.position).toBe(10);
      expect(cloned.paragraphId).toBe(1); // unchanged
      expect(cloned.anchorIndex).toBe(2); // recalculated for 'world': 35% of 5 = 1.75, rounded = 2
    });

    it('should recalculate anchor index when text changes', () => {
      const original = new Word('hi', 1, 0, 0);
      const cloned = original.clone({ text: 'javascript' });
      
      expect(cloned.anchorIndex).toBe(4); // 35% of 10 = 3.5, rounded = 4
    });
  });
});