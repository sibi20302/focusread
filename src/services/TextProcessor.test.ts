import { describe, it, expect, beforeEach } from 'vitest';
import { TextProcessor } from './TextProcessor';

describe('TextProcessor', () => {
  let processor: TextProcessor;

  beforeEach(() => {
    processor = new TextProcessor();
  });

  describe('File Upload Handling', () => {
    // Helper function to create mock files
    const createMockFile = (content: string, name: string, type: string): File => {
      const blob = new Blob([content], { type });
      return new File([blob], name, { type });
    };

    describe('processFile', () => {
      it('should process .txt files correctly', async () => {
        const content = 'Hello world!\n\nThis is a test file.';
        const file = createMockFile(content, 'test.txt', 'text/plain');
        
        const result = await processor.processFile(file);
        
        expect(result.totalWords).toBe(7);
        expect(result.paragraphs).toHaveLength(2);
        expect(result.words[0].text).toBe('Hello');
        expect(result.words[1].text).toBe('world');
      });

      it('should process .md files correctly', async () => {
        const content = '# Heading\n\nThis is **markdown** content.\n\n- List item\n- Another item';
        const file = createMockFile(content, 'test.md', 'text/markdown');
        
        const result = await processor.processFile(file);
        
        expect(result.totalWords).toBeGreaterThan(0);
        expect(result.paragraphs).toHaveLength(3); // Heading, paragraph, list
        expect(result.words.some(w => w.text === 'Heading')).toBe(true);
        expect(result.words.some(w => w.text === 'markdown')).toBe(true);
      });

      it('should handle files with .txt extension but no MIME type', async () => {
        const content = 'File without proper MIME type';
        const file = createMockFile(content, 'test.txt', '');
        
        const result = await processor.processFile(file);
        
        expect(result.totalWords).toBe(5);
        expect(result.words[0].text).toBe('File');
      });

      it('should handle files with .md extension but no MIME type', async () => {
        const content = '# Markdown without MIME type';
        const file = createMockFile(content, 'test.md', '');
        
        const result = await processor.processFile(file);
        
        expect(result.totalWords).toBe(4);
        expect(result.words[0].text).toBe('Markdown');
      });

      it('should reject unsupported file types', async () => {
        const file = createMockFile('content', 'test.pdf', 'application/pdf');
        
        await expect(processor.processFile(file)).rejects.toThrow(
          'Unsupported file type: application/pdf. Only .txt and .md files are supported.'
        );
      });

      it('should reject files that are too large', async () => {
        const content = 'x'.repeat(51 * 1024 * 1024); // 51MB
        const file = createMockFile(content, 'large.txt', 'text/plain');
        
        await expect(processor.processFile(file)).rejects.toThrow(
          'File too large: 51.0MB. Maximum size is 50MB.'
        );
      });

      it('should handle empty files', async () => {
        const file = createMockFile('', 'empty.txt', 'text/plain');
        
        const result = await processor.processFile(file);
        
        expect(result.words).toEqual([]);
        expect(result.paragraphs).toEqual([]);
        expect(result.totalWords).toBe(0);
      });

      it('should handle files with only whitespace', async () => {
        const file = createMockFile('   \n\n   \t\t   ', 'whitespace.txt', 'text/plain');
        
        const result = await processor.processFile(file);
        
        expect(result.words).toEqual([]);
        expect(result.paragraphs).toEqual([]);
        expect(result.totalWords).toBe(0);
      });

      it('should handle files with special characters and unicode', async () => {
        const content = 'Héllo wörld! 你好世界 🌍';
        const file = createMockFile(content, 'unicode.txt', 'text/plain');
        
        const result = await processor.processFile(file);
        
        expect(result.totalWords).toBe(4);
        expect(result.words[0].text).toBe('Héllo');
        expect(result.words[1].text).toBe('wörld');
        expect(result.words[2].text).toBe('你好世界');
        expect(result.words[3].text).toBe('🌍');
      });

      it('should handle very long files efficiently', async () => {
        // Create a file with many paragraphs and words
        const paragraphs = Array.from({ length: 100 }, (_, i) => 
          `Paragraph ${i + 1} with multiple words for testing performance and memory usage.`
        );
        const content = paragraphs.join('\n\n');
        const file = createMockFile(content, 'long.txt', 'text/plain');
        
        const startTime = Date.now();
        const result = await processor.processFile(file);
        const endTime = Date.now();
        
        expect(result.totalWords).toBe(1100); // 11 words per paragraph * 100 paragraphs
        expect(result.paragraphs).toHaveLength(100);
        expect(endTime - startTime).toBeLessThan(2000); // Should complete within 2 seconds
      });

      it('should preserve paragraph structure in uploaded files', async () => {
        const content = 'First paragraph with multiple sentences. It has more content.\n\nSecond paragraph here.\n\nThird paragraph with different content.';
        const file = createMockFile(content, 'paragraphs.txt', 'text/plain');
        
        const result = await processor.processFile(file);
        
        expect(result.paragraphs).toHaveLength(3);
        expect(result.paragraphs[0].text).toContain('First paragraph');
        expect(result.paragraphs[1].text).toContain('Second paragraph');
        expect(result.paragraphs[2].text).toContain('Third paragraph');
        
        // Check word indices are correct
        expect(result.paragraphs[0].startWordIndex).toBe(0);
        expect(result.paragraphs[1].startWordIndex).toBeGreaterThan(result.paragraphs[0].endWordIndex);
        expect(result.paragraphs[2].startWordIndex).toBeGreaterThan(result.paragraphs[1].endWordIndex);
      });
    });

    describe('file type validation', () => {
      it('should accept .txt files with text/plain MIME type', async () => {
        const file = createMockFile('content', 'test.txt', 'text/plain');
        await expect(processor.processFile(file)).resolves.toBeDefined();
      });

      it('should accept .md files with text/markdown MIME type', async () => {
        const file = createMockFile('content', 'test.md', 'text/markdown');
        await expect(processor.processFile(file)).resolves.toBeDefined();
      });

      it('should reject .doc files', async () => {
        const file = createMockFile('content', 'test.doc', 'application/msword');
        await expect(processor.processFile(file)).rejects.toThrow('Unsupported file type');
      });

      it('should reject .pdf files', async () => {
        const file = createMockFile('content', 'test.pdf', 'application/pdf');
        await expect(processor.processFile(file)).rejects.toThrow('Unsupported file type');
      });

      it('should reject .docx files', async () => {
        const file = createMockFile('content', 'test.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        await expect(processor.processFile(file)).rejects.toThrow('Unsupported file type');
      });

      it('should handle case-insensitive file extensions', async () => {
        const file1 = createMockFile('content', 'test.TXT', '');
        const file2 = createMockFile('content', 'test.MD', '');
        
        await expect(processor.processFile(file1)).resolves.toBeDefined();
        await expect(processor.processFile(file2)).resolves.toBeDefined();
      });
    });

    describe('error handling', () => {
      it('should handle file reading errors gracefully', async () => {
        // Create a mock file that will cause FileReader to fail
        const file = createMockFile('content', 'test.txt', 'text/plain');
        
        // Mock FileReader to simulate an error
        const originalFileReader = globalThis.FileReader;
        globalThis.FileReader = class MockFileReader {
          onerror: ((event: Event) => void) | null = null;
          readAsText() {
            setTimeout(() => {
              if (this.onerror) {
                this.onerror(new Event('error'));
              }
            }, 0);
          }
        } as unknown as typeof FileReader;
        
        await expect(processor.processFile(file)).rejects.toThrow('Failed to read file');
        
        // Restore original FileReader
        globalThis.FileReader = originalFileReader;
      });
    });
  });

  describe('processText', () => {
    it('should handle empty input', () => {
      const result = processor.processText('');
      expect(result.words).toEqual([]);
      expect(result.paragraphs).toEqual([]);
      expect(result.totalWords).toBe(0);
    });

    it('should handle null/undefined input', () => {
      const result1 = processor.processText(null as unknown as string);
      const result2 = processor.processText(undefined as unknown as string);
      
      expect(result1.words).toEqual([]);
      expect(result1.paragraphs).toEqual([]);
      expect(result1.totalWords).toBe(0);
      
      expect(result2.words).toEqual([]);
      expect(result2.paragraphs).toEqual([]);
      expect(result2.totalWords).toBe(0);
    });

    it('should process simple text correctly', () => {
      const input = 'Hello world! This is a test.';
      const result = processor.processText(input);
      
      expect(result.totalWords).toBe(6);
      expect(result.words).toHaveLength(6);
      expect(result.paragraphs).toHaveLength(1);
      
      // Check word extraction
      expect(result.words[0].text).toBe('Hello');
      expect(result.words[1].text).toBe('world');
      expect(result.words[2].text).toBe('This');
      expect(result.words[3].text).toBe('is');
      expect(result.words[4].text).toBe('a');
      expect(result.words[5].text).toBe('test');
    });

    it('should handle multiple paragraphs', () => {
      const input = 'First paragraph here.\n\nSecond paragraph here.\n\nThird paragraph.';
      const result = processor.processText(input);
      
      expect(result.paragraphs).toHaveLength(3);
      expect(result.paragraphs[0].id).toBe(0);
      expect(result.paragraphs[1].id).toBe(1);
      expect(result.paragraphs[2].id).toBe(2);
    });
  });

  describe('extractWords', () => {
    it('should extract words and strip punctuation', () => {
      const text = 'Hello, world! How are you?';
      const words = processor.extractWords(text);
      
      expect(words).toHaveLength(5);
      expect(words[0].text).toBe('Hello');
      expect(words[1].text).toBe('world');
      expect(words[2].text).toBe('How');
      expect(words[3].text).toBe('are');
      expect(words[4].text).toBe('you');
    });

    it('should handle contractions and hyphens', () => {
      const text = "Don't forget the well-known fact.";
      const words = processor.extractWords(text);
      
      expect(words).toHaveLength(5);
      expect(words[0].text).toBe("Don't");
      expect(words[3].text).toBe('well-known');
    });

    it('should assign correct paragraph IDs', () => {
      const text = 'First paragraph.\n\nSecond paragraph.';
      const words = processor.extractWords(text);
      
      expect(words[0].paragraphId).toBe(0);
      expect(words[1].paragraphId).toBe(0);
      expect(words[2].paragraphId).toBe(1);
      expect(words[3].paragraphId).toBe(1);
    });

    it('should assign correct positions', () => {
      const text = 'Word one two three';
      const words = processor.extractWords(text);
      
      expect(words[0].position).toBe(0);
      expect(words[1].position).toBe(1);
      expect(words[2].position).toBe(2);
      expect(words[3].position).toBe(3);
    });
  });

  describe('anchor position calculation', () => {
    it('should calculate anchor positions correctly', () => {
      const testCases = [
        { word: 'a', expectedAnchor: 0 },
        { word: 'at', expectedAnchor: 1 },
        { word: 'the', expectedAnchor: 1 },
        { word: 'word', expectedAnchor: 1 }, // 35% of 4 = 1.4, rounded = 1
        { word: 'hello', expectedAnchor: 2 }, // 35% of 5 = 1.75, rounded = 2
        { word: 'testing', expectedAnchor: 2 }, // 35% of 7 = 2.45, rounded = 2
        { word: 'wonderful', expectedAnchor: 3 }, // 35% of 9 = 3.15, rounded = 3
      ];

      testCases.forEach(({ word, expectedAnchor }) => {
        const words = processor.extractWords(word);
        expect(words[0].anchorIndex).toBe(expectedAnchor);
      });
    });

    it('should ensure anchor index is within word bounds', () => {
      const text = 'a bb ccc dddd eeeee ffffff';
      const words = processor.extractWords(text);
      
      words.forEach(word => {
        expect(word.anchorIndex).toBeGreaterThanOrEqual(0);
        expect(word.anchorIndex).toBeLessThan(word.text.length);
      });
    });
  });

  describe('detectParagraphs', () => {
    it('should detect single paragraph', () => {
      const text = 'This is a single paragraph with multiple sentences. It should be detected as one paragraph.';
      const paragraphs = processor.detectParagraphs(text);
      
      expect(paragraphs).toHaveLength(1);
      expect(paragraphs[0].id).toBe(0);
      expect(paragraphs[0].startWordIndex).toBe(0);
    });

    it('should detect multiple paragraphs', () => {
      const text = 'First paragraph here.\n\nSecond paragraph here.\n\nThird paragraph.';
      const paragraphs = processor.detectParagraphs(text);
      
      expect(paragraphs).toHaveLength(3);
      expect(paragraphs[0].text).toContain('First paragraph');
      expect(paragraphs[1].text).toContain('Second paragraph');
      expect(paragraphs[2].text).toContain('Third paragraph');
    });

    it('should calculate correct word indices for paragraphs', () => {
      const text = 'One two.\n\nThree four five.\n\nSix.';
      const paragraphs = processor.detectParagraphs(text);
      
      expect(paragraphs).toHaveLength(3);
      expect(paragraphs[0].startWordIndex).toBe(0);
      expect(paragraphs[0].endWordIndex).toBe(1); // "One two"
      expect(paragraphs[1].startWordIndex).toBe(2);
      expect(paragraphs[1].endWordIndex).toBe(4); // "Three four five"
      expect(paragraphs[2].startWordIndex).toBe(5);
      expect(paragraphs[2].endWordIndex).toBe(5); // "Six"
    });

    it('should handle empty paragraphs', () => {
      const text = 'First paragraph.\n\n\n\nSecond paragraph.';
      const paragraphs = processor.detectParagraphs(text);
      
      expect(paragraphs).toHaveLength(2);
      expect(paragraphs[0].text).toContain('First');
      expect(paragraphs[1].text).toContain('Second');
    });
  });

  describe('whitespace normalization', () => {
    it('should normalize multiple spaces to single spaces', () => {
      const text = 'Hello    world     test';
      const result = processor.processText(text);
      
      expect(result.words).toHaveLength(3);
      expect(result.words[0].text).toBe('Hello');
      expect(result.words[1].text).toBe('world');
      expect(result.words[2].text).toBe('test');
    });

    it('should handle tabs and newlines within paragraphs', () => {
      const text = 'Hello\t\tworld\ntest\r\nmore';
      const result = processor.processText(text);
      
      expect(result.words).toHaveLength(4);
      expect(result.paragraphs).toHaveLength(1);
    });

    it('should trim leading and trailing whitespace', () => {
      const text = '   Hello world   ';
      const result = processor.processText(text);
      
      expect(result.words).toHaveLength(2);
      expect(result.words[0].text).toBe('Hello');
      expect(result.words[1].text).toBe('world');
    });
  });

  describe('edge cases', () => {
    it('should handle text with only punctuation', () => {
      const text = '!@#$%^&*()';
      const result = processor.processText(text);
      
      expect(result.words).toHaveLength(0);
      expect(result.totalWords).toBe(0);
    });

    it('should handle mixed content with numbers', () => {
      const text = 'Test 123 more text';
      const result = processor.processText(text);
      
      expect(result.words).toHaveLength(4);
      expect(result.words[1].text).toBe('123');
    });

    it('should handle very long words', () => {
      const longWord = 'supercalifragilisticexpialidocious';
      const result = processor.processText(longWord);
      
      expect(result.words).toHaveLength(1);
      expect(result.words[0].text).toBe(longWord);
      expect(result.words[0].anchorIndex).toBeGreaterThan(0);
      expect(result.words[0].anchorIndex).toBeLessThan(longWord.length);
    });
  });
});