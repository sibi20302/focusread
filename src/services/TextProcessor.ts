// TextProcessor service - handles text parsing and preprocessing
import { ProcessedText } from '../models';
import { Word, Paragraph } from '../models';

export class TextProcessor {
  /**
   * Process a file upload and return processed text
   * Supports .txt and .md file formats
   */
  async processFile(file: File): Promise<ProcessedText> {
    // Validate file type
    if (!this.isSupportedFileType(file)) {
      throw new Error(`Unsupported file type: ${file.type}. Only .txt and .md files are supported.`);
    }

    // Validate file size (50MB limit for performance)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      throw new Error(`File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Maximum size is 50MB.`);
    }

    try {
      const text = await this.readFileContent(file);
      return this.processText(text);
    } catch (error) {
      throw new Error(`Failed to read file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Read file content as text
   */
  private async readFileContent(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (event) => {
        const result = event.target?.result;
        if (typeof result === 'string') {
          resolve(result);
        } else {
          reject(new Error('Failed to read file as text'));
        }
      };
      
      reader.onerror = () => {
        reject(new Error('File reading failed'));
      };
      
      reader.readAsText(file, 'UTF-8');
    });
  }

  /**
   * Check if file type is supported (.txt or .md)
   */
  private isSupportedFileType(file: File): boolean {
    const supportedTypes = ['text/plain', 'text/markdown'];
    const supportedExtensions = ['.txt', '.md'];
    
    // Check MIME type
    if (supportedTypes.includes(file.type)) {
      return true;
    }
    
    // Check file extension as fallback (some systems don't set MIME type correctly)
    const fileName = file.name.toLowerCase();
    return supportedExtensions.some(ext => fileName.endsWith(ext));
  }

  /**
   * Main method to process raw text input into structured format
   * Handles text normalization, punctuation stripping, and paragraph detection
   */
  processText(input: string): ProcessedText {
    if (!input || typeof input !== 'string') {
      return ProcessedText.empty();
    }

    // Step 1: Detect paragraphs on original text (preserve paragraph structure)
    const paragraphs = this.detectParagraphs(input);
    
    // Step 2: Extract words from original text (normalization happens per paragraph)
    const words = this.extractWords(input);
    
    return ProcessedText.create(words, paragraphs);
  }

  /**
   * Extract words from text with anchor position calculation
   * Strips punctuation while preserving word boundaries
   */
  extractWords(text: string): Word[] {
    if (!text || typeof text !== 'string') {
      return [];
    }

    const words: Word[] = [];
    let currentPosition = 0;

    // Split text into paragraphs first to track paragraph boundaries
    const paragraphTexts = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    
    paragraphTexts.forEach((paragraphText, paragraphIndex) => {
      // Extract words from this paragraph
      const paragraphWords = this.extractWordsFromParagraph(
        paragraphText, 
        paragraphIndex, 
        currentPosition
      );
      
      words.push(...paragraphWords);
      currentPosition += paragraphWords.length;
    });

    return words;
  }

  /**
   * Extract words from a single paragraph
   */
  private extractWordsFromParagraph(paragraphText: string, paragraphId: number, startPosition: number): Word[] {
    const words: Word[] = [];
    
    // Strip punctuation while preserving word boundaries
    // This regex matches word characters, handling contractions and hyphens within words
    const wordMatches = paragraphText.match(/\b[\w''-]+\b/g);
    
    if (!wordMatches) {
      return words;
    }

    wordMatches.forEach((wordText, index) => {
      // Clean the word of any remaining punctuation at edges
      const cleanWord = wordText.replace(/^[^\w]+|[^\w]+$/g, '');
      
      if (cleanWord.length > 0) {
        // Use Word.create factory method to create Word instance with calculated anchor
        const word = Word.create(cleanWord, paragraphId, startPosition + index);
        words.push(word);
      }
    });

    return words;
  }

  /**
   * Detect paragraphs in text and create paragraph objects
   * Preserves paragraph structure for synthesis stops
   */
  detectParagraphs(text: string): Paragraph[] {
    if (!text || typeof text !== 'string') {
      return [];
    }

    const paragraphs: Paragraph[] = [];
    const paragraphTexts = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    
    let currentWordIndex = 0;

    paragraphTexts.forEach((paragraphText, index) => {
      const normalizedParagraphText = this.normalizeWhitespace(paragraphText);
      
      // Use Paragraph.fromText factory method to create Paragraph instance
      const paragraph = Paragraph.fromText(index, normalizedParagraphText, currentWordIndex);
      
      if (!paragraph.isEmpty()) {
        paragraphs.push(paragraph);
        currentWordIndex = paragraph.endWordIndex + 1;
      }
    });

    return paragraphs;
  }

  /**
   * Normalize whitespace to single spaces between words
   * Requirement 1.6: normalize whitespace to single spaces between words
   */
  private normalizeWhitespace(text: string): string {
    return text
      // Replace multiple whitespace characters with single spaces
      .replace(/\s+/g, ' ')
      // Trim leading and trailing whitespace
      .trim();
  }
}