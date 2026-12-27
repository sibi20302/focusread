/**
 * Complete Paragraph Synthesis Demo
 * Demonstrates all aspects of the paragraph synthesis functionality
 * 
 * Requirements demonstrated: 4.1, 4.2, 4.4
 */

import { DisplayEngine } from '../services/DisplayEngine';
import { Word } from '../models/Word';
import { Paragraph } from '../models/Paragraph';
import { TextProcessor } from '../services/TextProcessor';

export class SynthesisCompleteDemo {
  private displayEngine: DisplayEngine;
  private displayElement: HTMLElement;
  private textProcessor: TextProcessor;
  private currentWordIndex: number = 0;
  private isPlaying: boolean = false;
  private playInterval: number | null = null;
  private words: Word[] = [];
  private paragraphs: Paragraph[] = [];

  constructor() {
    this.displayEngine = new DisplayEngine();
    this.textProcessor = new TextProcessor();
    this.displayElement = this.createDisplayElement();
    this.setupDemo();
  }

  private createDisplayElement(): HTMLElement {
    const container = document.createElement('div');
    container.style.width = '900px';
    container.style.height = '500px';
    container.style.margin = '20px auto';
    container.style.border = '2px solid #333';
    container.style.borderRadius = '8px';
    container.style.position = 'relative';
    
    document.body.appendChild(container);
    return container;
  }

  private setupDemo(): void {
    // Initialize display engine
    this.displayEngine.initialize(this.displayElement);

    // Process sample text with multiple paragraphs
    const sampleText = `
      This is the first paragraph of our demonstration. It shows how the FocusRead system displays words one by one with the anchored-letter technique. The red anchor letter helps maintain focus and reading speed.

      Here begins the second paragraph. When we reach the end of the previous paragraph, the system will pause and show the complete paragraph text. This allows readers to process and comprehend the content before continuing.

      The third paragraph demonstrates the resume functionality. Users can press the spacebar or click the continue button to resume reading. This synthesis feature prevents mindless skimming and encourages understanding.

      Finally, this last paragraph completes our demonstration. The paragraph synthesis feature is a key component of the FocusRead system, designed to improve comprehension while maintaining reading speed.
    `;

    const processedText = this.textProcessor.processText(sampleText);
    this.words = processedText.words;
    this.paragraphs = processedText.paragraphs;

    console.log(`📚 Loaded ${this.words.length} words in ${this.paragraphs.length} paragraphs`);
  }

  public start(): void {
    this.createControls();
    this.setupKeyboardHandlers();
    this.showInstructions();
    
    console.log('🚀 Synthesis demo started. Press Play to begin reading.');
  }

  private createControls(): void {
    const controlsContainer = document.createElement('div');
    controlsContainer.style.position = 'absolute';
    controlsContainer.style.top = '-60px';
    controlsContainer.style.left = '0';
    controlsContainer.style.right = '0';
    controlsContainer.style.display = 'flex';
    controlsContainer.style.justifyContent = 'center';
    controlsContainer.style.gap = '10px';
    controlsContainer.style.padding = '10px';
    controlsContainer.style.backgroundColor = '#f5f5f5';
    controlsContainer.style.borderRadius = '8px 8px 0 0';

    // Play/Pause button
    const playButton = document.createElement('button');
    playButton.textContent = 'Play';
    playButton.style.padding = '8px 16px';
    playButton.style.fontSize = '14px';
    playButton.style.cursor = 'pointer';
    playButton.style.border = '1px solid #ccc';
    playButton.style.borderRadius = '4px';
    playButton.style.backgroundColor = '#007bff';
    playButton.style.color = 'white';

    playButton.addEventListener('click', () => {
      this.togglePlayback();
      playButton.textContent = this.isPlaying ? 'Pause' : 'Play';
    });

    // Speed control
    const speedLabel = document.createElement('label');
    speedLabel.textContent = 'Speed: ';
    speedLabel.style.fontSize = '14px';
    speedLabel.style.display = 'flex';
    speedLabel.style.alignItems = 'center';
    speedLabel.style.gap = '5px';

    const speedSlider = document.createElement('input');
    speedSlider.type = 'range';
    speedSlider.min = '150';
    speedSlider.max = '800';
    speedSlider.value = '300';
    speedSlider.style.width = '100px';

    const speedValue = document.createElement('span');
    speedValue.textContent = '300 WPM';
    speedValue.style.fontSize = '12px';
    speedValue.style.minWidth = '60px';

    speedSlider.addEventListener('input', () => {
      const wpm = parseInt(speedSlider.value);
      speedValue.textContent = `${wpm} WPM`;
      this.updateSpeed(wpm);
    });

    speedLabel.appendChild(speedSlider);
    speedLabel.appendChild(speedValue);

    // Reset button
    const resetButton = document.createElement('button');
    resetButton.textContent = 'Reset';
    resetButton.style.padding = '8px 16px';
    resetButton.style.fontSize = '14px';
    resetButton.style.cursor = 'pointer';
    resetButton.style.border = '1px solid #ccc';
    resetButton.style.borderRadius = '4px';
    resetButton.style.backgroundColor = '#6c757d';
    resetButton.style.color = 'white';

    resetButton.addEventListener('click', () => {
      this.reset();
      playButton.textContent = 'Play';
    });

    controlsContainer.appendChild(playButton);
    controlsContainer.appendChild(speedLabel);
    controlsContainer.appendChild(resetButton);
    this.displayElement.appendChild(controlsContainer);
  }

  private showInstructions(): void {
    const instructions = document.createElement('div');
    instructions.innerHTML = `
      <h3 style="margin-top: 0;">Complete Paragraph Synthesis Demo</h3>
      <p><strong>Features demonstrated:</strong></p>
      <ul style="margin: 10px 0; padding-left: 20px;">
        <li><strong>Word-by-word display</strong> with anchored-letter technique</li>
        <li><strong>Automatic pause</strong> at paragraph boundaries (Req 4.1)</li>
        <li><strong>Full paragraph display</strong> during synthesis stops (Req 4.2)</li>
        <li><strong>Resume capability</strong> via spacebar or button click (Req 4.4)</li>
      </ul>
      <p><strong>Controls:</strong></p>
      <ul style="margin: 10px 0; padding-left: 20px;">
        <li>Click <strong>Play</strong> to start reading</li>
        <li>Press <strong>Spacebar</strong> to play/pause or resume from synthesis</li>
        <li>Adjust <strong>Speed</strong> slider for different reading speeds</li>
        <li>Click <strong>Reset</strong> to start over</li>
      </ul>
      <p style="color: #666; font-size: 14px;">
        <strong>Status:</strong> <span id="demo-status">Ready to start</span> | 
        <strong>Progress:</strong> <span id="demo-progress">0 / ${this.words.length} words</span>
      </p>
    `;
    instructions.style.padding = '20px';
    instructions.style.fontFamily = 'Arial, sans-serif';
    instructions.style.fontSize = '14px';
    instructions.style.lineHeight = '1.4';
    instructions.style.backgroundColor = '#f9f9f9';
    instructions.style.border = '1px solid #ddd';
    instructions.style.borderRadius = '8px';
    instructions.style.marginBottom = '20px';

    document.body.insertBefore(instructions, this.displayElement);
  }

  private setupKeyboardHandlers(): void {
    document.addEventListener('keydown', (event) => {
      // Handle synthesis keyboard events first
      if (this.displayEngine.handleKeyboardEvent(event)) {
        this.updateStatus('Resumed from synthesis via spacebar');
        return;
      }

      // Handle general playback controls
      if (event.code === 'Space') {
        event.preventDefault();
        this.togglePlayback();
        this.updateStatus(this.isPlaying ? 'Playing' : 'Paused');
      }
    });
  }

  private togglePlayback(): void {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  private play(): void {
    if (this.displayEngine.isSynthesisPaused()) {
      // If in synthesis, resume instead of starting playback
      this.displayEngine.resumeFromSynthesis();
      return;
    }

    this.isPlaying = true;
    this.updateStatus('Playing');
    this.scheduleNextWord();
  }

  private pause(): void {
    this.isPlaying = false;
    if (this.playInterval) {
      clearTimeout(this.playInterval);
      this.playInterval = null;
    }
    this.updateStatus('Paused');
  }

  private scheduleNextWord(): void {
    if (!this.isPlaying || this.displayEngine.isSynthesisPaused()) {
      return;
    }

    if (this.currentWordIndex >= this.words.length) {
      this.complete();
      return;
    }

    const currentWord = this.words[this.currentWordIndex];
    
    // Display the word
    this.displayEngine.renderWord(currentWord, { x: 450, y: 250 });
    
    // Update progress
    this.updateProgress();
    
    // Check if this is the last word of a paragraph
    const currentParagraph = this.paragraphs.find(p => p.containsWord(this.currentWordIndex));
    if (currentParagraph && currentParagraph.isLastWord(this.currentWordIndex)) {
      // Trigger synthesis stop
      this.triggerSynthesis(currentParagraph);
      return;
    }

    // Schedule next word
    this.currentWordIndex++;
    const interval = this.calculateInterval();
    this.playInterval = setTimeout(() => this.scheduleNextWord(), interval);
  }

  private triggerSynthesis(paragraph: Paragraph): void {
    this.updateStatus('Synthesis stop - processing paragraph');
    
    // Pause playback
    this.isPlaying = false;
    
    // Show paragraph synthesis with resume callback
    this.displayEngine.renderParagraphSynthesis(paragraph, () => {
      this.updateStatus('Resumed from synthesis - continuing reading');
      
      // Move to next word and resume playback
      this.currentWordIndex++;
      this.isPlaying = true;
      
      // Small delay before continuing
      setTimeout(() => this.scheduleNextWord(), 500);
    });
  }

  private calculateInterval(): number {
    // Default to 300 WPM, convert to milliseconds
    const wpm = 300;
    return Math.round(60000 / wpm);
  }

  private updateSpeed(wpm: number): void {
    // Speed changes will take effect on next word
    console.log(`Speed updated to ${wpm} WPM`);
  }

  private reset(): void {
    this.pause();
    this.currentWordIndex = 0;
    this.displayEngine.clearDisplay();
    this.updateStatus('Reset - ready to start');
    this.updateProgress();
  }

  private complete(): void {
    this.pause();
    this.updateStatus('Reading completed!');
    console.log('🎉 Demo completed successfully!');
  }

  private updateStatus(status: string): void {
    const statusElement = document.getElementById('demo-status');
    if (statusElement) {
      statusElement.textContent = status;
    }
    console.log(`📊 Status: ${status}`);
  }

  private updateProgress(): void {
    const progressElement = document.getElementById('demo-progress');
    if (progressElement) {
      progressElement.textContent = `${this.currentWordIndex} / ${this.words.length} words`;
    }
  }

  public destroy(): void {
    this.pause();
    this.displayEngine.destroy();
    
    // Remove elements
    if (this.displayElement.parentNode) {
      this.displayElement.parentNode.removeChild(this.displayElement);
    }
    
    // Remove instructions
    const instructions = document.querySelector('div');
    if (instructions && instructions.innerHTML.includes('Complete Paragraph Synthesis Demo')) {
      instructions.remove();
    }
  }
}

// Auto-run demo if loaded directly
if (typeof window !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    const demo = new SynthesisCompleteDemo();
    demo.start();
    
    // Auto-cleanup after 2 minutes
    setTimeout(() => {
      demo.destroy();
      console.log('🧹 Demo auto-cleanup completed');
    }, 120000);
  });
}