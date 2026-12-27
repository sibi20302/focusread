/**
 * DisplayEngine integration tests
 * Tests the DisplayEngine with real Word and Paragraph models
 * 
 * Requirements tested: 2.1, 2.3, 2.4, 2.5, 2.6, 7.5, 8.2
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { DisplayEngine } from './DisplayEngine';
import { Word } from '../models/Word';
import { Paragraph } from '../models/Paragraph';

describe('DisplayEngine Integration Tests', () => {
  let displayEngine: DisplayEngine;

  beforeEach(() => {
    displayEngine = new DisplayEngine();
  });

  describe('Word integration', () => {
    it('should work with Word.create factory method', () => {
      const word = Word.create('reading', 1, 0);
      
      expect(word.text).toBe('reading');
      expect(word.anchorIndex).toBe(Word.calculateAnchorIndex('reading'));
      expect(displayEngine.calculateAnchorPosition(word)).toBe(word.anchorIndex);
    });

    it('should handle word parts correctly', () => {
      const word = Word.create('extraordinary', 1, 0);
      
      expect(word.getPreAnchor()).toBe('extr');
      expect(word.getAnchorLetter()).toBe('a');
      expect(word.getPostAnchor()).toBe('ordinary');
      
      // DisplayEngine should be able to calculate position
      expect(displayEngine.calculateAnchorPosition(word)).toBe(4);
    });

    it('should work with various word lengths', () => {
      const words = [
        Word.create('a', 1, 0),
        Word.create('the', 1, 1),
        Word.create('reading', 1, 2),
        Word.create('extraordinary', 1, 3),
        Word.create('antidisestablishmentarianism', 1, 4)
      ];

      words.forEach(word => {
        expect(() => displayEngine.calculateAnchorPosition(word)).not.toThrow();
        expect(displayEngine.calculateAnchorPosition(word)).toBe(word.anchorIndex);
      });
    });
  });

  describe('Paragraph integration', () => {
    it('should work with Paragraph model', () => {
      const paragraph = new Paragraph(
        1,
        0,
        10,
        'This is a test paragraph for the DisplayEngine integration test.'
      );

      expect(paragraph.id).toBe(1);
      expect(paragraph.text).toContain('DisplayEngine');
      expect(paragraph.getWordCount()).toBe(11);
    });

    it('should integrate paragraph synthesis with real DOM', () => {
      // Create real DOM element for integration test
      const realElement = document.createElement('div');
      realElement.style.width = '800px';
      realElement.style.height = '400px';
      document.body.appendChild(realElement);

      const realDisplayEngine = new DisplayEngine();
      realDisplayEngine.initialize(realElement);

      const paragraph = new Paragraph(
        1, 0, 5,
        'Integration test paragraph for synthesis functionality.'
      );

      let resumeCalled = false;
      
      // Test synthesis rendering
      expect(() => realDisplayEngine.renderParagraphSynthesis(paragraph, () => {
        resumeCalled = true;
      })).not.toThrow();

      expect(realDisplayEngine.isSynthesisPaused()).toBe(true);

      // Test resume
      realDisplayEngine.resumeFromSynthesis();
      expect(resumeCalled).toBe(true);
      expect(realDisplayEngine.isSynthesisPaused()).toBe(false);

      // Cleanup
      realDisplayEngine.destroy();
      document.body.removeChild(realElement);
    });
  });

  describe('Configuration validation', () => {
    it('should have correct default color scheme', () => {
      const config = displayEngine.getConfig();

      // Requirement 2.3: Red anchor letter
      expect(config.anchorColor).toBe('#ff0000');
      
      // Requirement 2.4: White text
      expect(config.textColor).toBe('#ffffff');
      
      // Requirement 2.5: Black background
      expect(config.backgroundColor).toBe('#000000');
    });

    it('should allow configuration updates', () => {
      const newConfig = {
        fontSize: 72,
        fontFamily: 'Arial'
      };

      displayEngine.updateConfig(newConfig);
      const config = displayEngine.getConfig();

      expect(config.fontSize).toBe(72);
      expect(config.fontFamily).toBe('Arial');
      // Should preserve other settings
      expect(config.anchorColor).toBe('#ff0000');
    });
  });

  describe('Anchor positioning requirements', () => {
    it('should calculate anchor positions within 30-40% range (Requirement 2.2)', () => {
      const testWords = [
        { word: 'test', expectedRange: [1, 2] },
        { word: 'reading', expectedRange: [2, 3] },
        { word: 'extraordinary', expectedRange: [4, 5] },
        { word: 'antidisestablishmentarianism', expectedRange: [8, 11] }
      ];

      testWords.forEach(({ word, expectedRange }) => {
        const wordObj = Word.create(word, 1, 0);
        const anchorIndex = displayEngine.calculateAnchorPosition(wordObj);
        
        // Verify anchor is within expected range (30-40% of word length)
        expect(anchorIndex).toBeGreaterThanOrEqual(expectedRange[0]);
        expect(anchorIndex).toBeLessThanOrEqual(expectedRange[1]);
        
        // Verify it's within bounds
        expect(anchorIndex).toBeGreaterThanOrEqual(0);
        expect(anchorIndex).toBeLessThan(word.length);
      });
    });

    it('should handle edge cases for anchor calculation', () => {
      const edgeCases = [
        Word.create('a', 1, 0),      // Single character
        Word.create('to', 1, 1),     // Two characters
        Word.create('the', 1, 2),    // Three characters
      ];

      edgeCases.forEach(word => {
        const anchorIndex = displayEngine.calculateAnchorPosition(word);
        expect(anchorIndex).toBeGreaterThanOrEqual(0);
        expect(anchorIndex).toBeLessThan(word.text.length);
      });
    });
  });

  describe('Performance considerations', () => {
    it('should handle rapid word changes efficiently', () => {
      const words = Array.from({ length: 100 }, (_, i) => 
        Word.create(`word${i}`, 1, i)
      );

      const startTime = performance.now();
      
      words.forEach(word => {
        displayEngine.calculateAnchorPosition(word);
      });
      
      const endTime = performance.now();
      const duration = endTime - startTime;

      // Should complete 100 calculations in reasonable time (< 10ms)
      expect(duration).toBeLessThan(10);
    });
  });
});