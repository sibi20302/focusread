/**
 * ProcessedText class - manages collections of words and paragraphs
 * Provides navigation methods and paragraph detection capabilities
 * 
 * Requirements: 1.5 (preserve paragraph structure), 2.1 (word positioning)
 */

import { Word } from './Word';
import { Paragraph } from './Paragraph';
import { ProcessedText as IProcessedText } from '../types';

export class ProcessedText implements IProcessedText {
  public readonly words: Word[];
  public readonly paragraphs: Paragraph[];
  public readonly totalWords: number;

  constructor(words: Word[], paragraphs: Paragraph[]) {
    this.words = [...words]; // Create defensive copy
    this.paragraphs = [...paragraphs]; // Create defensive copy
    this.totalWords = words.length;
  }

  /**
   * Get a word by its position index
   * Returns null if index is out of bounds
   */
  getWordAt(index: number): Word | null {
    if (index < 0 || index >= this.words.length) {
      return null;
    }
    return this.words[index];
  }

  /**
   * Get the next word from a given position
   * Returns null if at the end of the text
   */
  getNextWord(currentIndex: number): Word | null {
    return this.getWordAt(currentIndex + 1);
  }

  /**
   * Get the previous word from a given position
   * Returns null if at the beginning of the text
   */
  getPreviousWord(currentIndex: number): Word | null {
    return this.getWordAt(currentIndex - 1);
  }

  /**
   * Navigate forward by a specified number of words
   * Returns the new index, clamped to valid bounds
   */
  navigateForward(currentIndex: number, wordCount: number = 1): number {
    const newIndex = currentIndex + wordCount;
    return Math.min(newIndex, this.totalWords - 1);
  }

  /**
   * Navigate backward by a specified number of words
   * Returns the new index, clamped to valid bounds
   */
  navigateBackward(currentIndex: number, wordCount: number = 1): number {
    const newIndex = currentIndex - wordCount;
    return Math.max(newIndex, 0);
  }

  /**
   * Find the paragraph that contains a given word index
   * Returns null if no paragraph contains the word
   */
  findParagraphForWord(wordIndex: number): Paragraph | null {
    return this.paragraphs.find(paragraph => 
      paragraph.containsWord(wordIndex)
    ) || null;
  }

  /**
   * Get the paragraph by its ID
   * Returns null if paragraph is not found
   */
  getParagraphById(paragraphId: number): Paragraph | null {
    return this.paragraphs.find(paragraph => 
      paragraph.id === paragraphId
    ) || null;
  }

  /**
   * Check if a word index is at the start of a paragraph
   * Used for paragraph boundary detection
   */
  isAtParagraphStart(wordIndex: number): boolean {
    const paragraph = this.findParagraphForWord(wordIndex);
    return paragraph ? paragraph.isFirstWord(wordIndex) : false;
  }

  /**
   * Check if a word index is at the end of a paragraph
   * Used for triggering synthesis stops
   */
  isAtParagraphEnd(wordIndex: number): boolean {
    const paragraph = this.findParagraphForWord(wordIndex);
    return paragraph ? paragraph.isLastWord(wordIndex) : false;
  }

  /**
   * Get the next paragraph boundary (start of next paragraph)
   * Returns -1 if no next paragraph exists
   */
  getNextParagraphStart(currentWordIndex: number): number {
    const currentParagraph = this.findParagraphForWord(currentWordIndex);
    if (!currentParagraph) {
      return -1;
    }

    // Find the next paragraph after the current one
    const nextParagraph = this.paragraphs.find(paragraph => 
      paragraph.startWordIndex > currentParagraph.endWordIndex
    );

    return nextParagraph ? nextParagraph.startWordIndex : -1;
  }

  /**
   * Get the previous paragraph boundary (start of previous paragraph)
   * Returns -1 if no previous paragraph exists
   */
  getPreviousParagraphStart(currentWordIndex: number): number {
    const currentParagraph = this.findParagraphForWord(currentWordIndex);
    if (!currentParagraph) {
      return -1;
    }

    // Find the previous paragraph before the current one
    const previousParagraphs = this.paragraphs.filter(paragraph => 
      paragraph.endWordIndex < currentParagraph.startWordIndex
    );

    if (previousParagraphs.length === 0) {
      return -1;
    }

    // Get the last (most recent) previous paragraph
    const previousParagraph = previousParagraphs[previousParagraphs.length - 1];
    return previousParagraph.startWordIndex;
  }

  /**
   * Get all words within a specific paragraph
   * Returns empty array if paragraph is not found
   */
  getWordsInParagraph(paragraphId: number): Word[] {
    const paragraph = this.getParagraphById(paragraphId);
    if (!paragraph) {
      return [];
    }

    return this.words.slice(paragraph.startWordIndex, paragraph.endWordIndex + 1);
  }

  /**
   * Get reading progress as a percentage (0-1)
   * Based on current word position
   */
  getReadingProgress(currentWordIndex: number): number {
    if (this.totalWords === 0) {
      return 0;
    }
    
    const clampedIndex = Math.max(0, Math.min(currentWordIndex, this.totalWords - 1));
    return (clampedIndex + 1) / this.totalWords;
  }

  /**
   * Get reading progress within the current paragraph (0-1)
   * Returns -1 if word is not in any paragraph
   */
  getParagraphProgress(currentWordIndex: number): number {
    const paragraph = this.findParagraphForWord(currentWordIndex);
    if (!paragraph) {
      return -1;
    }

    return paragraph.getReadingProgress(currentWordIndex);
  }

  /**
   * Check if the text is empty (no words)
   */
  isEmpty(): boolean {
    return this.totalWords === 0;
  }

  /**
   * Check if a word index is valid
   */
  isValidWordIndex(index: number): boolean {
    return index >= 0 && index < this.totalWords;
  }

  /**
   * Get the first word in the text
   * Returns null if text is empty
   */
  getFirstWord(): Word | null {
    return this.getWordAt(0);
  }

  /**
   * Get the last word in the text
   * Returns null if text is empty
   */
  getLastWord(): Word | null {
    return this.getWordAt(this.totalWords - 1);
  }

  /**
   * Find words that match a search pattern
   * Returns array of word indices that match
   */
  findWords(searchPattern: string | RegExp): number[] {
    const pattern = typeof searchPattern === 'string' 
      ? new RegExp(searchPattern, 'i') 
      : searchPattern;

    const matchingIndices: number[] = [];
    
    this.words.forEach((word, index) => {
      if (pattern.test(word.text)) {
        matchingIndices.push(index);
      }
    });

    return matchingIndices;
  }

  /**
   * Get statistics about the processed text
   */
  getStatistics(): {
    totalWords: number;
    totalParagraphs: number;
    averageWordsPerParagraph: number;
    longestWord: string;
    shortestWord: string;
  } {
    if (this.isEmpty()) {
      return {
        totalWords: 0,
        totalParagraphs: 0,
        averageWordsPerParagraph: 0,
        longestWord: '',
        shortestWord: ''
      };
    }

    const wordLengths = this.words.map(word => word.text.length);
    const longestWordIndex = wordLengths.indexOf(Math.max(...wordLengths));
    const shortestWordIndex = wordLengths.indexOf(Math.min(...wordLengths));

    return {
      totalWords: this.totalWords,
      totalParagraphs: this.paragraphs.length,
      averageWordsPerParagraph: this.paragraphs.length > 0 
        ? this.totalWords / this.paragraphs.length 
        : 0,
      longestWord: this.words[longestWordIndex]?.text || '',
      shortestWord: this.words[shortestWordIndex]?.text || ''
    };
  }

  /**
   * Create a slice of the processed text from start to end index
   * Useful for creating sub-sections or previews
   */
  slice(startIndex: number, endIndex?: number): ProcessedText {
    const actualEndIndex = endIndex ?? this.totalWords;
    const slicedWords = this.words.slice(startIndex, actualEndIndex);
    
    // Filter paragraphs that intersect with the slice range
    const slicedParagraphs = this.paragraphs.filter(paragraph => {
      return paragraph.startWordIndex < actualEndIndex && 
             paragraph.endWordIndex >= startIndex;
    }).map(paragraph => {
      // Adjust paragraph indices to be relative to the slice
      const adjustedStartIndex = Math.max(0, paragraph.startWordIndex - startIndex);
      const adjustedEndIndex = Math.min(
        slicedWords.length - 1, 
        paragraph.endWordIndex - startIndex
      );
      
      return paragraph.clone({
        startWordIndex: adjustedStartIndex,
        endWordIndex: adjustedEndIndex
      });
    });

    return new ProcessedText(slicedWords, slicedParagraphs);
  }

  /**
   * Factory method to create ProcessedText from arrays
   * Validates that the data is consistent
   */
  static create(words: Word[], paragraphs: Paragraph[]): ProcessedText {
    // Validate that paragraph word ranges are consistent with word array
    const totalWords = words.length;
    
    for (const paragraph of paragraphs) {
      if (paragraph.startWordIndex < 0 || 
          paragraph.endWordIndex >= totalWords ||
          paragraph.startWordIndex > paragraph.endWordIndex) {
        throw new Error(
          `Invalid paragraph range: ${paragraph.startWordIndex}-${paragraph.endWordIndex} ` +
          `for text with ${totalWords} words`
        );
      }
    }

    return new ProcessedText(words, paragraphs);
  }

  /**
   * Create an empty ProcessedText instance
   */
  static empty(): ProcessedText {
    return new ProcessedText([], []);
  }

  /**
   * Get a string representation for debugging
   */
  toString(): string {
    return `ProcessedText(words=${this.totalWords}, paragraphs=${this.paragraphs.length})`;
  }

  /**
   * Convert to plain object (for serialization)
   */
  toJSON(): IProcessedText {
    return {
      words: this.words,
      paragraphs: this.paragraphs,
      totalWords: this.totalWords
    };
  }
}