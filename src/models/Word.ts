/**
 * Word class - represents a single word with anchor position calculation
 * Implements the core Word data model for the FocusRead system
 * 
 * Requirements: 2.2 - Anchor position calculation (30-40% rule)
 */
export class Word {
  constructor(
    public text: string,
    public anchorIndex: number,
    public paragraphId: number,
    public position: number
  ) {}

  /**
   * Get the anchor letter (the highlighted letter at the fixed position)
   * Requirements: 2.2 - Anchor letter positioning
   */
  getAnchorLetter(): string {
    if (this.anchorIndex >= 0 && this.anchorIndex < this.text.length) {
      return this.text[this.anchorIndex];
    }
    return this.text[0] || '';
  }

  /**
   * Get the text before the anchor letter
   * Used for rendering the word with proper anchor positioning
   */
  getPreAnchor(): string {
    if (this.anchorIndex <= 0) {
      return '';
    }
    return this.text.substring(0, this.anchorIndex);
  }

  /**
   * Get the text after the anchor letter
   * Used for rendering the word with proper anchor positioning
   */
  getPostAnchor(): string {
    if (this.anchorIndex >= this.text.length - 1) {
      return '';
    }
    return this.text.substring(this.anchorIndex + 1);
  }

  /**
   * Calculate anchor position for a word using the 30-40% rule
   * Static method for creating Word instances with proper anchor calculation
   * 
   * Requirements: 2.2 - Anchor position calculation (30-40% rule)
   */
  static calculateAnchorIndex(word: string): number {
    const length = Array.from(word).length;
    
    if (length <= 1) return 0;
    if (length <= 3) return 1;
    
    // 35% as middle of the 30-40% range, rounded to nearest integer
    const percentage = 0.35;
    return Math.round(length * percentage);
  }

  /**
   * Factory method to create a Word instance with calculated anchor position
   * 
   * @param text - The word text
   * @param paragraphId - ID of the paragraph this word belongs to
   * @param position - Position of this word in the overall text
   * @returns Word instance with calculated anchor index
   */
  static create(text: string, paragraphId: number, position: number): Word {
    const anchorIndex = Word.calculateAnchorIndex(text);
    return new Word(text, anchorIndex, paragraphId, position);
  }

  /**
   * Get the length of the word
   */
  getLength(): number {
    return this.text.length;
  }

  /**
   * Check if this word is valid (non-empty text)
   */
  isValid(): boolean {
    return this.text.length > 0;
  }

  /**
   * Get a string representation of the word for debugging
   */
  toString(): string {
    return `Word("${this.text}", anchor=${this.anchorIndex}, para=${this.paragraphId}, pos=${this.position})`;
  }

  /**
   * Create a copy of this word with updated properties
   */
  clone(updates: Partial<Pick<Word, 'text' | 'paragraphId' | 'position'>> = {}): Word {
    const newText = updates.text ?? this.text;
    const newParagraphId = updates.paragraphId ?? this.paragraphId;
    const newPosition = updates.position ?? this.position;
    
    // Recalculate anchor index if text changed
    const newAnchorIndex = updates.text ? Word.calculateAnchorIndex(newText) : this.anchorIndex;
    
    return new Word(newText, newAnchorIndex, newParagraphId, newPosition);
  }
}