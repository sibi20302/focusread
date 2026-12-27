/**
 * Paragraph class - represents a paragraph with word range tracking
 * Implements the core Paragraph data model for the FocusRead system
 * 
 * Requirements: 2.2 - Paragraph structure for synthesis stops
 */
export class Paragraph {
  constructor(
    public id: number,
    public startWordIndex: number,
    public endWordIndex: number,
    public text: string
  ) {}

  /**
   * Get the number of words in this paragraph
   * Used for tracking reading progress and synthesis stops
   */
  getWordCount(): number {
    return this.endWordIndex - this.startWordIndex + 1;
  }

  /**
   * Check if a given word index is contained within this paragraph
   * Used for determining when to trigger synthesis stops
   * 
   * @param wordIndex - The global word index to check
   * @returns true if the word is in this paragraph
   */
  containsWord(wordIndex: number): boolean {
    return wordIndex >= this.startWordIndex && wordIndex <= this.endWordIndex;
  }

  /**
   * Check if this paragraph is empty (no words)
   */
  isEmpty(): boolean {
    return this.getWordCount() <= 0;
  }

  /**
   * Get the range of word indices for this paragraph
   * Returns a tuple of [start, end] indices
   */
  getWordRange(): [number, number] {
    return [this.startWordIndex, this.endWordIndex];
  }

  /**
   * Check if a word index is the first word of this paragraph
   * Used for paragraph boundary detection
   */
  isFirstWord(wordIndex: number): boolean {
    return wordIndex === this.startWordIndex;
  }

  /**
   * Check if a word index is the last word of this paragraph
   * Used for triggering synthesis stops
   */
  isLastWord(wordIndex: number): boolean {
    return wordIndex === this.endWordIndex;
  }

  /**
   * Get the relative position of a word within this paragraph
   * Returns -1 if the word is not in this paragraph
   * 
   * @param wordIndex - The global word index
   * @returns The relative position (0-based) within the paragraph, or -1 if not found
   */
  getRelativeWordPosition(wordIndex: number): number {
    if (!this.containsWord(wordIndex)) {
      return -1;
    }
    return wordIndex - this.startWordIndex;
  }

  /**
   * Calculate reading progress through this paragraph as a percentage
   * 
   * @param currentWordIndex - The current global word index
   * @returns Progress as a number between 0 and 1, or -1 if word is not in this paragraph
   */
  getReadingProgress(currentWordIndex: number): number {
    if (!this.containsWord(currentWordIndex)) {
      return -1;
    }
    
    const totalWords = this.getWordCount();
    
    // Handle empty paragraphs
    if (totalWords <= 0) {
      return 0;
    }
    
    const relativePosition = this.getRelativeWordPosition(currentWordIndex);
    return (relativePosition + 1) / totalWords;
  }

  /**
   * Factory method to create a Paragraph from text content
   * Calculates word indices based on the provided starting position
   * 
   * @param id - Paragraph ID
   * @param text - The paragraph text content
   * @param startWordIndex - The starting word index for this paragraph
   * @returns Paragraph instance with calculated word range
   */
  static fromText(id: number, text: string, startWordIndex: number): Paragraph {
    // Normalize and trim the text first
    const normalizedText = text.trim();
    
    // Count words in the text using the same logic as TextProcessor
    const wordMatches = normalizedText.match(/\b[\w''-]+\b/g);
    const wordCount = wordMatches ? wordMatches.length : 0;
    
    // Handle empty text case
    if (wordCount === 0) {
      return new Paragraph(id, startWordIndex, startWordIndex - 1, normalizedText);
    }
    
    const endWordIndex = startWordIndex + wordCount - 1;
    return new Paragraph(id, startWordIndex, endWordIndex, normalizedText);
  }

  /**
   * Get a string representation of the paragraph for debugging
   */
  toString(): string {
    return `Paragraph(id=${this.id}, words=${this.startWordIndex}-${this.endWordIndex}, count=${this.getWordCount()})`;
  }

  /**
   * Create a copy of this paragraph with updated properties
   */
  clone(updates: Partial<Pick<Paragraph, 'id' | 'startWordIndex' | 'endWordIndex' | 'text'>> = {}): Paragraph {
    return new Paragraph(
      updates.id ?? this.id,
      updates.startWordIndex ?? this.startWordIndex,
      updates.endWordIndex ?? this.endWordIndex,
      updates.text ?? this.text
    );
  }

  /**
   * Split this paragraph at a specific word index
   * Returns two paragraphs: before and after the split point
   * 
   * @param splitWordIndex - The global word index where to split
   * @returns Array of two paragraphs, or null if split is not possible
   */
  splitAt(splitWordIndex: number): [Paragraph, Paragraph] | null {
    if (!this.containsWord(splitWordIndex) || splitWordIndex === this.startWordIndex) {
      return null;
    }

    // Create first paragraph (up to but not including split word)
    const firstParagraph = new Paragraph(
      this.id,
      this.startWordIndex,
      splitWordIndex - 1,
      this.text // Note: text splitting would require word-level text tracking
    );

    // Create second paragraph (from split word to end)
    const secondParagraph = new Paragraph(
      this.id + 0.5, // Temporary ID strategy for split paragraphs
      splitWordIndex,
      this.endWordIndex,
      this.text
    );

    return [firstParagraph, secondParagraph];
  }
}