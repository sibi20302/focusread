// KeyboardHandler service - manages global keyboard shortcuts for FocusRead

export interface KeyboardHandlerConfig {
  onPlayPause?: () => void;
  onNavigateBackward?: (wordCount: number) => void;
  onNavigateForward?: (wordCount: number) => void;
  onSpeedChange?: (wpm: number) => void;
}

export class KeyboardHandler {
  private config: KeyboardHandlerConfig;
  private isEnabled: boolean = true;
  private boundHandleKeyDown: (event: KeyboardEvent) => void;

  constructor(config: KeyboardHandlerConfig = {}) {
    this.config = config;
    this.boundHandleKeyDown = this.handleKeyDown.bind(this);
  }

  /**
   * Enable global keyboard event listening
   */
  enable(): void {
    if (!this.isEnabled) {
      this.isEnabled = true;
      document.addEventListener('keydown', this.boundHandleKeyDown, true);
    }
  }

  /**
   * Disable global keyboard event listening
   */
  disable(): void {
    if (this.isEnabled) {
      this.isEnabled = false;
      document.removeEventListener('keydown', this.boundHandleKeyDown, true);
    }
  }

  /**
   * Update the configuration callbacks
   */
  updateConfig(config: Partial<KeyboardHandlerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Handle global keyboard events
   */
  private handleKeyDown(event: KeyboardEvent): void {
    // Skip if keyboard handler is disabled
    if (!this.isEnabled) {
      return;
    }

    // Skip if user is typing in an input field
    if (this.isInputElement(event.target)) {
      return;
    }

    // Handle keyboard shortcuts
    switch (event.code) {
      case 'Space':
        event.preventDefault();
        event.stopPropagation();
        this.handlePlayPause();
        break;

      case 'ArrowLeft':
        event.preventDefault();
        event.stopPropagation();
        this.handleNavigateBackward();
        break;

      case 'ArrowRight':
        event.preventDefault();
        event.stopPropagation();
        this.handleNavigateForward();
        break;

      // Optional: Speed control shortcuts
      case 'Minus':
      case 'NumpadSubtract':
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault();
          event.stopPropagation();
          this.handleSpeedDecrease();
        }
        break;

      case 'Equal':
      case 'NumpadAdd':
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault();
          event.stopPropagation();
          this.handleSpeedIncrease();
        }
        break;

      default:
        // Don't prevent default for unhandled keys
        break;
    }
  }

  /**
   * Check if the event target is an input element where we should not intercept keys
   */
  private isInputElement(target: EventTarget | null): boolean {
    if (!target || !(target instanceof Element)) {
      return false;
    }

    const tagName = target.tagName.toLowerCase();
    const inputTypes = ['input', 'textarea', 'select'];
    
    // Check if it's an input element
    if (inputTypes.includes(tagName)) {
      return true;
    }

    // Check if it's contentEditable
    if (target.getAttribute('contenteditable') === 'true') {
      return true;
    }

    // Check if it's inside a contentEditable element
    let parent = target.parentElement;
    while (parent) {
      if (parent.getAttribute('contenteditable') === 'true') {
        return true;
      }
      parent = parent.parentElement;
    }

    return false;
  }

  /**
   * Handle play/pause toggle
   */
  private handlePlayPause(): void {
    if (this.config.onPlayPause) {
      this.config.onPlayPause();
    }
  }

  /**
   * Handle backward navigation (5 words)
   */
  private handleNavigateBackward(): void {
    if (this.config.onNavigateBackward) {
      this.config.onNavigateBackward(5);
    }
  }

  /**
   * Handle forward navigation (5 words)
   */
  private handleNavigateForward(): void {
    if (this.config.onNavigateForward) {
      this.config.onNavigateForward(5);
    }
  }

  /**
   * Handle speed decrease (optional feature)
   */
  private handleSpeedDecrease(): void {
    // This could be implemented to decrease speed by 25 WPM
    // For now, we'll leave it as a placeholder
  }

  /**
   * Handle speed increase (optional feature)
   */
  private handleSpeedIncrease(): void {
    // This could be implemented to increase speed by 25 WPM
    // For now, we'll leave it as a placeholder
  }

  /**
   * Get the current enabled state
   */
  isKeyboardHandlerEnabled(): boolean {
    return this.isEnabled;
  }

  /**
   * Cleanup - remove event listeners
   */
  destroy(): void {
    this.disable();
  }
}