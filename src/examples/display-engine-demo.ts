/**
 * DisplayEngine Demo
 * Demonstrates the DisplayEngine functionality with sample words
 * 
 * This demo shows how to:
 * 1. Initialize the DisplayEngine
 * 2. Render words with fixed anchor positioning
 * 3. Handle paragraph synthesis
 * 4. Use proper color schemes
 */
import { DisplayEngine } from '../services/DisplayEngine';
import { Word } from '../models/Word';
import { Paragraph } from '../models/Paragraph';
import { Position } from '../types';

export function runDisplayEngineDemo(): void {
  console.log('=== DisplayEngine Demo ===');

  // Create DisplayEngine instance
  const displayEngine = new DisplayEngine();

  // Create a mock display element (in real usage, this would be a DOM element)
  const mockDisplayElement = {
    style: {} as CSSStyleDeclaration,
    innerHTML: '',
    appendChild: () => {},
    createElement: () => ({})
  } as unknown as HTMLElement;

  // Initialize the display engine
  displayEngine.initialize(mockDisplayElement);
  console.log('✓ DisplayEngine initialized');

  // Demo 1: Basic word rendering
  console.log('\n--- Demo 1: Basic Word Rendering ---');
  const sampleWords = [
    Word.create('Focus', 1, 0),
    Word.create('reading', 1, 1),
    Word.create('speed', 1, 2),
    Word.create('extraordinary', 1, 3)
  ];

  const anchorPosition: Position = { x: 400, y: 300 }; // Center of screen

  sampleWords.forEach((word, index) => {
    const anchorIndex = displayEngine.calculateAnchorPosition(word);
    console.log(`Word ${index + 1}: "${word.text}"`);
    console.log(`  - Anchor letter: "${word.getAnchorLetter()}" at index ${anchorIndex}`);
    console.log(`  - Pre-anchor: "${word.getPreAnchor()}"`);
    console.log(`  - Post-anchor: "${word.getPostAnchor()}"`);
    
    // Simulate rendering (in real usage, this would update the DOM)
    displayEngine.renderWord(word, anchorPosition);
    console.log(`  ✓ Rendered with fixed anchor positioning`);
  });

  // Demo 2: Color scheme verification
  console.log('\n--- Demo 2: Color Scheme Configuration ---');
  const config = displayEngine.getConfig();
  console.log('Default color scheme:');
  console.log(`  - Anchor color: ${config.anchorColor} (should be red)`);
  console.log(`  - Text color: ${config.textColor} (should be white)`);
  console.log(`  - Background: ${config.backgroundColor} (should be black)`);
  console.log(`  - Font size: ${config.fontSize}px`);
  console.log(`  - Font family: ${config.fontFamily}`);

  // Demo 3: Configuration updates
  console.log('\n--- Demo 3: Configuration Updates ---');
  displayEngine.updateConfig({
    fontSize: 60,
    fontFamily: 'Arial'
  });
  const updatedConfig = displayEngine.getConfig();
  console.log('Updated configuration:');
  console.log(`  - Font size: ${updatedConfig.fontSize}px (updated)`);
  console.log(`  - Font family: ${updatedConfig.fontFamily} (updated)`);
  console.log(`  - Anchor color: ${updatedConfig.anchorColor} (preserved)`);

  // Demo 4: Paragraph synthesis
  console.log('\n--- Demo 4: Paragraph Synthesis ---');
  const sampleParagraph = new Paragraph(
    1,
    0,
    10,
    'This is a sample paragraph that demonstrates the synthesis feature. ' +
    'When readers reach the end of a paragraph, they can pause and review ' +
    'the complete text for better comprehension.'
  );

  console.log(`Paragraph ${sampleParagraph.id}:`);
  console.log(`  - Word range: ${sampleParagraph.startWordIndex}-${sampleParagraph.endWordIndex}`);
  console.log(`  - Word count: ${sampleParagraph.getWordCount()}`);
  console.log(`  - Text preview: "${sampleParagraph.text.substring(0, 50)}..."`);
  
  displayEngine.renderParagraphSynthesis(sampleParagraph);
  console.log('  ✓ Paragraph synthesis rendered');

  // Demo 5: Anchor positioning consistency
  console.log('\n--- Demo 5: Anchor Positioning Consistency ---');
  const wordsOfDifferentLengths = [
    Word.create('I', 1, 0),
    Word.create('am', 1, 1),
    Word.create('reading', 1, 2),
    Word.create('extraordinarily', 1, 3),
    Word.create('antidisestablishmentarianism', 1, 4)
  ];

  console.log('Anchor positioning for words of different lengths:');
  wordsOfDifferentLengths.forEach(word => {
    const anchorIndex = displayEngine.calculateAnchorPosition(word);
    const percentage = ((anchorIndex / word.text.length) * 100).toFixed(1);
    console.log(`  "${word.text}" (${word.text.length} chars) -> anchor at index ${anchorIndex} (${percentage}%)`);
  });

  // Demo 6: Performance test
  console.log('\n--- Demo 6: Performance Test ---');
  const manyWords = Array.from({ length: 1000 }, (_, i) => 
    Word.create(`word${i}`, 1, i)
  );

  const startTime = performance.now();
  manyWords.forEach(word => {
    displayEngine.calculateAnchorPosition(word);
  });
  const endTime = performance.now();

  console.log(`Processed ${manyWords.length} words in ${(endTime - startTime).toFixed(2)}ms`);
  console.log(`Average: ${((endTime - startTime) / manyWords.length).toFixed(4)}ms per word`);

  // Cleanup
  displayEngine.clearDisplay();
  displayEngine.destroy();
  console.log('\n✓ DisplayEngine demo completed successfully');
}

// Export for use in other demos or tests
export { DisplayEngine };