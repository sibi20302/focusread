/**
 * DisplayEngine Paragraph Synthesis Integration Tests
 * Tests the complete paragraph synthesis functionality
 * 
 * Requirements tested: 4.1, 4.2, 4.4
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { DisplayEngine } from './DisplayEngine';
import { Word } from '../models/Word';
import { Paragraph } from '../models/Paragraph';

describe('DisplayEngine Paragraph Synthesis Integration', () => {
  let displayEngine: DisplayEngine;
  let displayElement: HTMLElement;

  beforeEach(() => {
    // Create a real DOM element for testing
    displayElement = document.createElement('div');
    displayElement.style.width = '800px';
    displayElement.style.height = '400px';
    document.body.appendChild(displayElement);

    displayEngine = new DisplayEngine();
    displayEngine.initialize(displayElement);
  });

  afterEach(() => {
    displayEngine.destroy();
    if (displayElement.parentNode) {
      displayElement.parentNode.removeChild(displayElement);
    }
  });

  describe('Paragraph synthesis workflow (Requirements 4.1, 4.2, 4.4)', () => {
    it('should complete full synthesis workflow', () => {
      const paragraph = new Paragraph(
        1,
        0,
        10,
        'This is a test paragraph for synthesis. It demonstrates the pause and resume functionality.'
      );

      let resumeCallbackExecuted = false;
      const onResume = () => {
        resumeCallbackExecuted = true;
      };

      // Step 1: Render normal word first
      const word = Word.create('reading', 1, 0);
      displayEngine.renderWord(word, { x: 400, y: 200 });
      expect(displayEngine.isSynthesisPaused()).toBe(false);

      // Step 2: Trigger paragraph synthesis (Requirement 4.1 - pause at paragraph end)
      displayEngine.renderParagraphSynthesis(paragraph, onResume);
      
      // Verify synthesis is active (Requirement 4.1)
      expect(displayEngine.isSynthesisPaused()).toBe(true);
      expect(resumeCallbackExecuted).toBe(false);

      // Verify paragraph text is displayed (Requirement 4.2)
      const paragraphElements = displayElement.querySelectorAll('div');
      const paragraphTextElement = Array.from(paragraphElements).find(el => 
        el.textContent?.includes('This is a test paragraph')
      );
      expect(paragraphTextElement).toBeTruthy();
      expect(paragraphTextElement?.style.display).toBe('block');

      // Verify synthesis controls are shown (Requirement 4.4)
      const buttons = displayElement.querySelectorAll('button');
      expect(buttons.length).toBeGreaterThan(0);
      const continueButton = Array.from(buttons).find(btn => 
        btn.textContent?.includes('Continue Reading')
      );
      expect(continueButton).toBeTruthy();

      // Step 3: Resume from synthesis (Requirement 4.4 - user input to continue)
      displayEngine.resumeFromSynthesis();
      
      // Verify synthesis is no longer active
      expect(displayEngine.isSynthesisPaused()).toBe(false);
      expect(resumeCallbackExecuted).toBe(true);

      // Verify paragraph display is hidden
      expect(paragraphTextElement?.style.display).toBe('none');
    });

    it('should handle keyboard resume (spacebar)', () => {
      const paragraph = new Paragraph(1, 0, 5, 'Test paragraph for keyboard control.');
      
      let resumeCallbackExecuted = false;
      displayEngine.renderParagraphSynthesis(paragraph, () => {
        resumeCallbackExecuted = true;
      });

      expect(displayEngine.isSynthesisPaused()).toBe(true);

      // Test spacebar key event (Requirement 4.4 - user input)
      const spaceEvent = new KeyboardEvent('keydown', { 
        code: 'Space',
        key: ' ',
        bubbles: true,
        cancelable: true
      });

      const handled = displayEngine.handleKeyboardEvent(spaceEvent);
      
      expect(handled).toBe(true);
      expect(displayEngine.isSynthesisPaused()).toBe(false);
      expect(resumeCallbackExecuted).toBe(true);
    });

    it('should handle button click resume', () => {
      const paragraph = new Paragraph(1, 0, 5, 'Test paragraph for button control.');
      
      let resumeCallbackExecuted = false;
      displayEngine.renderParagraphSynthesis(paragraph, () => {
        resumeCallbackExecuted = true;
      });

      expect(displayEngine.isSynthesisPaused()).toBe(true);

      // Find and click the continue button
      const buttons = displayElement.querySelectorAll('button');
      const continueButton = Array.from(buttons).find(btn => 
        btn.textContent?.includes('Continue Reading')
      ) as HTMLButtonElement;

      expect(continueButton).toBeTruthy();
      
      // Simulate button click
      continueButton.click();
      
      expect(displayEngine.isSynthesisPaused()).toBe(false);
      expect(resumeCallbackExecuted).toBe(true);
    });

    it('should maintain proper display state transitions', () => {
      const word = Word.create('test', 1, 0);
      const paragraph = new Paragraph(1, 0, 5, 'Test paragraph content.');

      // Start with word display
      displayEngine.renderWord(word, { x: 400, y: 200 });
      
      // Verify word elements are visible
      const wordElements = displayElement.querySelectorAll('span');
      expect(wordElements.length).toBeGreaterThan(0);

      // Switch to synthesis
      displayEngine.renderParagraphSynthesis(paragraph);
      
      // Verify word elements are hidden and paragraph is shown
      const paragraphDiv = Array.from(displayElement.querySelectorAll('div')).find(el => 
        el.textContent?.includes('Test paragraph content')
      );
      expect(paragraphDiv?.style.display).toBe('block');

      // Resume and verify state
      displayEngine.resumeFromSynthesis();
      expect(paragraphDiv?.style.display).toBe('none');
    });

    it('should handle multiple synthesis cycles', () => {
      const paragraph1 = new Paragraph(1, 0, 5, 'First test paragraph.');
      const paragraph2 = new Paragraph(2, 6, 10, 'Second test paragraph.');

      let resume1Called = false;
      let resume2Called = false;

      // First synthesis cycle
      displayEngine.renderParagraphSynthesis(paragraph1, () => {
        resume1Called = true;
      });
      expect(displayEngine.isSynthesisPaused()).toBe(true);
      
      displayEngine.resumeFromSynthesis();
      expect(resume1Called).toBe(true);
      expect(displayEngine.isSynthesisPaused()).toBe(false);

      // Second synthesis cycle
      displayEngine.renderParagraphSynthesis(paragraph2, () => {
        resume2Called = true;
      });
      expect(displayEngine.isSynthesisPaused()).toBe(true);
      
      displayEngine.resumeFromSynthesis();
      expect(resume2Called).toBe(true);
      expect(displayEngine.isSynthesisPaused()).toBe(false);
    });
  });

  describe('Error handling and edge cases', () => {
    it('should handle synthesis without resume callback', () => {
      const paragraph = new Paragraph(1, 0, 5, 'Test paragraph.');
      
      expect(() => displayEngine.renderParagraphSynthesis(paragraph)).not.toThrow();
      expect(displayEngine.isSynthesisPaused()).toBe(true);
      
      expect(() => displayEngine.resumeFromSynthesis()).not.toThrow();
      expect(displayEngine.isSynthesisPaused()).toBe(false);
    });

    it('should handle empty paragraph text', () => {
      const emptyParagraph = new Paragraph(1, 0, 0, '');
      
      expect(() => displayEngine.renderParagraphSynthesis(emptyParagraph)).not.toThrow();
      expect(displayEngine.isSynthesisPaused()).toBe(true);
      
      displayEngine.resumeFromSynthesis();
      expect(displayEngine.isSynthesisPaused()).toBe(false);
    });

    it('should handle clear display during synthesis', () => {
      const paragraph = new Paragraph(1, 0, 5, 'Test paragraph.');
      
      displayEngine.renderParagraphSynthesis(paragraph);
      expect(displayEngine.isSynthesisPaused()).toBe(true);
      
      displayEngine.clearDisplay();
      expect(displayEngine.isSynthesisPaused()).toBe(false);
    });
  });
});