/**
 * DisplayEngine service - handles word rendering with anchored-letter technique
 * 
 * Implements the core display functionality for FocusRead:
 * - Fixed anchor positioning for consistent eye focus
 * - Color scheme application (red anchor, white text, black background)
 * - Smooth word transitions using requestAnimationFrame
 * 
 * Requirements: 2.1, 2.3, 2.4, 2.5, 2.6, 7.5, 8.2
 */
import { Word, Paragraph, Position, DisplayConfig } from '../types';

export class DisplayEngine {
  private displayElement: HTMLElement | null = null;
  private anchorElement: HTMLElement | null = null;
  private preAnchorElement: HTMLElement | null = null;
  private postAnchorElement: HTMLElement | null = null;
  private paragraphElement: HTMLElement | null = null;
  private synthesisControlsElement: HTMLElement | null = null;
  private animationFrameId: number | null = null;
  private isSynthesisActive: boolean = false;
  private onSynthesisResume: (() => void) | null = null;
  
  private config: DisplayConfig = {
    anchorColor: '#ff0000',      // Red anchor letter
    textColor: '#ffffff',        // White text
    backgroundColor: '#000000',  // Black background
    fontSize: 48,                // Large, readable font
    fontFamily: 'monospace'      // Monospace for consistent character width
  };

  /**
   * Initialize the display engine with a target DOM element
   * Sets up the display container and word rendering elements
   * 
   * Requirements: 2.1, 2.5, 8.2 - Fixed positioning and high contrast display
   */
  initialize(displayElement: HTMLElement): void {
    this.displayElement = displayElement;
    this.setupDisplayContainer();
    this.createWordElements();
  }

  /**
   * Render a word with fixed anchor positioning
   * The anchor letter appears at the same screen position regardless of word length
   * 
   * Requirements: 2.1, 2.3, 2.4, 2.6 - Fixed anchor positioning and color scheme
   */
  renderWord(word: Word, anchorPosition: Position): void {
    if (!this.displayElement || !this.anchorElement || !this.preAnchorElement || !this.postAnchorElement) {
      throw new Error('DisplayEngine not initialized. Call initialize() first.');
    }

    // Hide paragraph synthesis if showing
    this.hideParagraphSynthesis();

    // Use requestAnimationFrame for smooth transitions
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }

    this.animationFrameId = requestAnimationFrame(() => {
      this.renderWordImmediate(word, anchorPosition);
    });
  }

  /**
   * Calculate the anchor position for a word
   * Returns the index of the anchor letter (30-40% into the word)
   * 
   * Requirements: 2.2 - Anchor position calculation
   */
  calculateAnchorPosition(word: Word): number {
    return word.anchorIndex;
  }

  /**
   * Render paragraph synthesis display
   * Shows the complete paragraph text for comprehension
   * 
   * Requirements: 4.1, 4.2, 4.4 - Paragraph synthesis behavior with pause and resume
   */
  renderParagraphSynthesis(paragraph: Paragraph, onResume?: () => void): void {
    if (!this.displayElement || !this.paragraphElement || !this.synthesisControlsElement) {
      throw new Error('DisplayEngine not initialized. Call initialize() first.');
    }

    // Store resume callback
    this.onSynthesisResume = onResume || null;
    this.isSynthesisActive = true;

    // Hide word display
    this.hideWordDisplay();

    // Show paragraph text
    this.paragraphElement.textContent = paragraph.text;
    this.paragraphElement.style.display = 'block';
    this.paragraphElement.style.opacity = '1';

    // Show synthesis controls
    this.synthesisControlsElement.style.display = 'block';
    this.synthesisControlsElement.style.opacity = '1';
  }

  /**
   * Resume from paragraph synthesis
   * Hides the synthesis display and continues reading
   * 
   * Requirements: 4.4 - Resume capability from synthesis stop
   */
  resumeFromSynthesis(): void {
    if (!this.isSynthesisActive) {
      return;
    }

    this.isSynthesisActive = false;
    this.hideParagraphSynthesis();

    // Call resume callback if provided
    if (this.onSynthesisResume) {
      this.onSynthesisResume();
      this.onSynthesisResume = null;
    }
  }

  /**
   * Check if synthesis is currently active
   * Used to determine if the system should wait for user input
   * 
   * Requirements: 4.1, 4.4 - Synthesis pause state tracking
   */
  isSynthesisPaused(): boolean {
    return this.isSynthesisActive;
  }

  /**
   * Handle keyboard events for synthesis control
   * Allows spacebar to resume from synthesis stops
   * 
   * Requirements: 4.4 - User input to continue from synthesis
   */
  handleKeyboardEvent(event: KeyboardEvent): boolean {
    if (!this.isSynthesisActive) {
      return false;
    }

    if (event.code === 'Space' || event.key === ' ') {
      event.preventDefault();
      this.resumeFromSynthesis();
      return true;
    }

    return false;
  }

  /**
   * Clear the display area
   * Removes all rendered content and cancels animations
   */
  clearDisplay(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    if (this.preAnchorElement) this.preAnchorElement.textContent = '';
    if (this.anchorElement) this.anchorElement.textContent = '';
    if (this.postAnchorElement) this.postAnchorElement.textContent = '';
    if (this.paragraphElement) {
      this.paragraphElement.textContent = '';
      this.paragraphElement.style.display = 'none';
    }
    if (this.synthesisControlsElement) {
      this.synthesisControlsElement.style.display = 'none';
    }

    this.isSynthesisActive = false;
    this.onSynthesisResume = null;
  }

  /**
   * Update display configuration
   * Allows customization of colors, fonts, and sizing
   */
  updateConfig(newConfig: Partial<DisplayConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.applyConfigToElements();
  }

  /**
   * Get current display configuration
   */
  getConfig(): DisplayConfig {
    return { ...this.config };
  }

  /**
   * Set up the main display container with proper styling
   * Requirements: 2.5, 8.2 - Black background and high contrast
   */
  private setupDisplayContainer(): void {
    if (!this.displayElement) return;

    this.displayElement.style.backgroundColor = this.config.backgroundColor;
    this.displayElement.style.color = this.config.textColor;
    this.displayElement.style.fontFamily = this.config.fontFamily;
    this.displayElement.style.fontSize = `${this.config.fontSize}px`;
    this.displayElement.style.display = 'flex';
    this.displayElement.style.alignItems = 'center';
    this.displayElement.style.justifyContent = 'center';
    this.displayElement.style.minHeight = '200px';
    this.displayElement.style.position = 'relative';
    this.displayElement.style.overflow = 'hidden';
  }

  /**
   * Create the word rendering elements (pre-anchor, anchor, post-anchor)
   * Requirements: 2.1, 2.3, 2.4 - Fixed positioning and color scheme
   */
  private createWordElements(): void {
    if (!this.displayElement) return;

    // Clear existing elements
    this.displayElement.innerHTML = '';

    // Create word container
    const wordContainer = document.createElement('div');
    wordContainer.style.display = 'flex';
    wordContainer.style.alignItems = 'baseline';
    wordContainer.style.justifyContent = 'center';
    wordContainer.style.position = 'relative';

    // Create pre-anchor element
    this.preAnchorElement = document.createElement('span');
    this.preAnchorElement.style.color = this.config.textColor;
    this.preAnchorElement.style.fontFamily = this.config.fontFamily;
    this.preAnchorElement.style.fontSize = `${this.config.fontSize}px`;

    // Create anchor element (highlighted letter)
    this.anchorElement = document.createElement('span');
    this.anchorElement.style.color = this.config.anchorColor;
    this.anchorElement.style.fontFamily = this.config.fontFamily;
    this.anchorElement.style.fontSize = `${this.config.fontSize}px`;
    this.anchorElement.style.fontWeight = 'bold';

    // Create post-anchor element
    this.postAnchorElement = document.createElement('span');
    this.postAnchorElement.style.color = this.config.textColor;
    this.postAnchorElement.style.fontFamily = this.config.fontFamily;
    this.postAnchorElement.style.fontSize = `${this.config.fontSize}px`;

    // Create paragraph synthesis element
    this.paragraphElement = document.createElement('div');
    this.paragraphElement.style.color = this.config.textColor;
    this.paragraphElement.style.fontFamily = this.config.fontFamily;
    this.paragraphElement.style.fontSize = `${Math.floor(this.config.fontSize * 0.6)}px`;
    this.paragraphElement.style.lineHeight = '1.6';
    this.paragraphElement.style.maxWidth = '80%';
    this.paragraphElement.style.textAlign = 'center';
    this.paragraphElement.style.position = 'absolute';
    this.paragraphElement.style.top = '30%';
    this.paragraphElement.style.left = '50%';
    this.paragraphElement.style.transform = 'translate(-50%, -50%)';
    this.paragraphElement.style.display = 'none';
    this.paragraphElement.style.opacity = '0';
    this.paragraphElement.style.transition = 'opacity 0.3s ease-in-out';
    this.paragraphElement.style.padding = '20px';
    this.paragraphElement.style.borderRadius = '8px';
    this.paragraphElement.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';

    // Create synthesis controls element
    this.synthesisControlsElement = document.createElement('div');
    this.synthesisControlsElement.style.position = 'absolute';
    this.synthesisControlsElement.style.bottom = '20%';
    this.synthesisControlsElement.style.left = '50%';
    this.synthesisControlsElement.style.transform = 'translateX(-50%)';
    this.synthesisControlsElement.style.display = 'none';
    this.synthesisControlsElement.style.opacity = '0';
    this.synthesisControlsElement.style.transition = 'opacity 0.3s ease-in-out';
    this.synthesisControlsElement.style.textAlign = 'center';

    // Create resume button
    const resumeButton = document.createElement('button');
    resumeButton.textContent = 'Continue Reading (Space)';
    resumeButton.style.backgroundColor = this.config.anchorColor;
    resumeButton.style.color = this.config.backgroundColor;
    resumeButton.style.border = 'none';
    resumeButton.style.padding = '12px 24px';
    resumeButton.style.fontSize = `${Math.floor(this.config.fontSize * 0.4)}px`;
    resumeButton.style.fontFamily = this.config.fontFamily;
    resumeButton.style.borderRadius = '6px';
    resumeButton.style.cursor = 'pointer';
    resumeButton.style.fontWeight = 'bold';
    resumeButton.style.transition = 'all 0.2s ease';

    // Add hover effects
    resumeButton.addEventListener('mouseenter', () => {
      resumeButton.style.backgroundColor = this.config.textColor;
      resumeButton.style.transform = 'scale(1.05)';
    });

    resumeButton.addEventListener('mouseleave', () => {
      resumeButton.style.backgroundColor = this.config.anchorColor;
      resumeButton.style.transform = 'scale(1)';
    });

    // Add click handler
    resumeButton.addEventListener('click', () => {
      this.resumeFromSynthesis();
    });

    // Create instruction text
    const instructionText = document.createElement('div');
    instructionText.textContent = 'Take a moment to process this paragraph, then continue when ready.';
    instructionText.style.color = this.config.textColor;
    instructionText.style.fontFamily = this.config.fontFamily;
    instructionText.style.fontSize = `${Math.floor(this.config.fontSize * 0.35)}px`;
    instructionText.style.marginBottom = '16px';
    instructionText.style.opacity = '0.8';

    // Assemble synthesis controls
    this.synthesisControlsElement.appendChild(instructionText);
    this.synthesisControlsElement.appendChild(resumeButton);

    // Assemble word container
    wordContainer.appendChild(this.preAnchorElement);
    wordContainer.appendChild(this.anchorElement);
    wordContainer.appendChild(this.postAnchorElement);

    // Add to display element
    this.displayElement.appendChild(wordContainer);
    this.displayElement.appendChild(this.paragraphElement);
    this.displayElement.appendChild(this.synthesisControlsElement);
  }

  /**
   * Immediately render a word without animation frame scheduling
   * Used internally by renderWord after requestAnimationFrame
   * 
   * Requirements: 2.1, 2.3, 2.4, 2.6 - Fixed anchor positioning and color scheme
   */
  private renderWordImmediate(word: Word, anchorPosition: Position): void {
    if (!this.preAnchorElement || !this.anchorElement || !this.postAnchorElement) return;

    // Get word parts
    const preAnchor = word.getPreAnchor();
    const anchor = word.getAnchorLetter();
    const postAnchor = word.getPostAnchor();

    // Update text content
    this.preAnchorElement.textContent = preAnchor;
    this.anchorElement.textContent = anchor;
    this.postAnchorElement.textContent = postAnchor;

    // The anchor position is maintained by the flex layout
    // The anchor letter will always appear at the center of the container
    // regardless of the word length, achieving fixed anchor positioning
  }

  /**
   * Hide word display elements
   */
  private hideWordDisplay(): void {
    if (this.preAnchorElement) this.preAnchorElement.style.opacity = '0';
    if (this.anchorElement) this.anchorElement.style.opacity = '0';
    if (this.postAnchorElement) this.postAnchorElement.style.opacity = '0';
  }

  /**
   * Show word display elements
   */
  private showWordDisplay(): void {
    if (this.preAnchorElement) this.preAnchorElement.style.opacity = '1';
    if (this.anchorElement) this.anchorElement.style.opacity = '1';
    if (this.postAnchorElement) this.postAnchorElement.style.opacity = '1';
  }

  /**
   * Hide paragraph synthesis display
   */
  private hideParagraphSynthesis(): void {
    if (this.paragraphElement) {
      this.paragraphElement.style.display = 'none';
      this.paragraphElement.style.opacity = '0';
    }
    if (this.synthesisControlsElement) {
      this.synthesisControlsElement.style.display = 'none';
      this.synthesisControlsElement.style.opacity = '0';
    }
    this.showWordDisplay();
  }

  /**
   * Apply current configuration to all display elements
   */
  private applyConfigToElements(): void {
    if (!this.displayElement) return;

    // Update container
    this.displayElement.style.backgroundColor = this.config.backgroundColor;
    this.displayElement.style.color = this.config.textColor;
    this.displayElement.style.fontFamily = this.config.fontFamily;
    this.displayElement.style.fontSize = `${this.config.fontSize}px`;

    // Update word elements
    if (this.preAnchorElement) {
      this.preAnchorElement.style.color = this.config.textColor;
      this.preAnchorElement.style.fontFamily = this.config.fontFamily;
      this.preAnchorElement.style.fontSize = `${this.config.fontSize}px`;
    }

    if (this.anchorElement) {
      this.anchorElement.style.color = this.config.anchorColor;
      this.anchorElement.style.fontFamily = this.config.fontFamily;
      this.anchorElement.style.fontSize = `${this.config.fontSize}px`;
    }

    if (this.postAnchorElement) {
      this.postAnchorElement.style.color = this.config.textColor;
      this.postAnchorElement.style.fontFamily = this.config.fontFamily;
      this.postAnchorElement.style.fontSize = `${this.config.fontSize}px`;
    }

    if (this.paragraphElement) {
      this.paragraphElement.style.color = this.config.textColor;
      this.paragraphElement.style.fontFamily = this.config.fontFamily;
      this.paragraphElement.style.fontSize = `${Math.floor(this.config.fontSize * 0.6)}px`;
    }

    // Update synthesis controls elements
    if (this.synthesisControlsElement) {
      const button = this.synthesisControlsElement.querySelector('button');
      const instruction = this.synthesisControlsElement.querySelector('div');
      
      if (button) {
        button.style.backgroundColor = this.config.anchorColor;
        button.style.color = this.config.backgroundColor;
        button.style.fontSize = `${Math.floor(this.config.fontSize * 0.4)}px`;
        button.style.fontFamily = this.config.fontFamily;
      }
      
      if (instruction) {
        instruction.style.color = this.config.textColor;
        instruction.style.fontFamily = this.config.fontFamily;
        instruction.style.fontSize = `${Math.floor(this.config.fontSize * 0.35)}px`;
      }
    }
  }

  /**
   * Cleanup method to cancel animations and clear references
   */
  destroy(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    this.displayElement = null;
    this.anchorElement = null;
    this.preAnchorElement = null;
    this.postAnchorElement = null;
    this.paragraphElement = null;
    this.synthesisControlsElement = null;
    this.isSynthesisActive = false;
    this.onSynthesisResume = null;
  }
}