/**
 * Paragraph Synthesis Demo
 * Demonstrates the paragraph synthesis display functionality
 * 
 * Requirements tested: 4.1, 4.2, 4.4
 */

import { DisplayEngine } from '../services/DisplayEngine';
import { Word } from '../models/Word';
import { Paragraph } from '../models/Paragraph';

export function runParagraphSynthesisDemo(): void {
  console.log('🚀 Starting Paragraph Synthesis Demo');

  // Create a mock display element
  const displayElement = document.createElement('div');
  displayElement.style.width = '800px';
  displayElement.style.height = '400px';
  displayElement.style.border = '2px solid #333';
  displayElement.style.margin = '20px auto';
  document.body.appendChild(displayElement);

  // Initialize DisplayEngine
  const displayEngine = new DisplayEngine();
  displayEngine.initialize(displayElement);

  // Create test paragraph
  const testParagraph = new Paragraph(
    1,
    0,
    15,
    'This is a test paragraph for demonstrating the synthesis functionality. The paragraph synthesis feature pauses reading at paragraph boundaries and displays the complete paragraph text for comprehension. This allows readers to process and understand the content before continuing to the next paragraph.'
  );

  // Create some test words
  const words = [
    Word.create('This', 1, 0),
    Word.create('is', 1, 1),
    Word.create('a', 1, 2),
    Word.create('test', 1, 3),
    Word.create('word', 1, 4),
    Word.create('sequence', 1, 5)
  ];

  let currentWordIndex = 0;
  let isInSynthesis = false;

  // Function to display next word
  function displayNextWord(): void {
    if (isInSynthesis || currentWordIndex >= words.length) {
      return;
    }

    const word = words[currentWordIndex];
    displayEngine.renderWord(word, { x: 400, y: 200 });
    
    console.log(`Displaying word ${currentWordIndex + 1}: "${word.text}"`);
    currentWordIndex++;

    // Simulate reaching end of paragraph after 3 words
    if (currentWordIndex === 3) {
      setTimeout(() => {
        console.log('📖 Triggering paragraph synthesis...');
        isInSynthesis = true;
        
        displayEngine.renderParagraphSynthesis(testParagraph, () => {
          console.log('✅ Resumed from synthesis');
          isInSynthesis = false;
          
          // Continue with next word after a short delay
          setTimeout(displayNextWord, 500);
        });
      }, 1000);
    } else if (currentWordIndex < words.length) {
      // Continue with next word
      setTimeout(displayNextWord, 800);
    }
  }

  // Add keyboard event listener for spacebar
  const keyboardHandler = (event: KeyboardEvent) => {
    if (displayEngine.handleKeyboardEvent(event)) {
      console.log('⌨️ Spacebar pressed - resuming from synthesis');
    }
  };

  document.addEventListener('keydown', keyboardHandler);

  // Add instructions
  const instructions = document.createElement('div');
  instructions.innerHTML = `
    <h3>Paragraph Synthesis Demo</h3>
    <p>This demo shows the paragraph synthesis functionality:</p>
    <ul>
      <li>Words will display one by one</li>
      <li>After the 3rd word, synthesis will trigger</li>
      <li>The complete paragraph will be shown</li>
      <li>Press SPACE or click "Continue Reading" to resume</li>
    </ul>
    <p><strong>Status:</strong> <span id="demo-status">Starting...</span></p>
  `;
  instructions.style.padding = '20px';
  instructions.style.fontFamily = 'Arial, sans-serif';
  document.body.insertBefore(instructions, displayElement);

  // Update status
  const statusElement = document.getElementById('demo-status');
  if (statusElement) {
    statusElement.textContent = 'Displaying words...';
  }

  // Start the demo
  setTimeout(() => {
    console.log('🎬 Starting word display sequence...');
    displayNextWord();
  }, 1000);

  // Cleanup function
  setTimeout(() => {
    console.log('🧹 Cleaning up demo...');
    document.removeEventListener('keydown', keyboardHandler);
    displayEngine.destroy();
    
    if (statusElement) {
      statusElement.textContent = 'Demo completed!';
    }
  }, 30000); // Clean up after 30 seconds
}

// Auto-run demo if this file is loaded directly
if (typeof window !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    runParagraphSynthesisDemo();
  });
}