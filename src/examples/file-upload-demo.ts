// Demo file to show file upload functionality
// This demonstrates how the TextProcessor handles file uploads

import { TextProcessor } from '../services/TextProcessor';

// Example usage of file upload functionality
export async function demonstrateFileUpload() {
  const processor = new TextProcessor();

  // Example 1: Processing a .txt file
  console.log('=== .txt File Processing Demo ===');
  
  // Simulate a .txt file
  const txtContent = `Hello world!

This is a sample text file with multiple paragraphs.

It demonstrates the file upload functionality of FocusRead.`;
  
  const txtBlob = new Blob([txtContent], { type: 'text/plain' });
  const txtFile = new File([txtBlob], 'sample.txt', { type: 'text/plain' });
  
  try {
    const txtResult = await processor.processFile(txtFile);
    console.log('Processed .txt file:');
    console.log(`- Total words: ${txtResult.totalWords}`);
    console.log(`- Paragraphs: ${txtResult.paragraphs.length}`);
    console.log(`- First few words: ${txtResult.words.slice(0, 5).map(w => w.text).join(', ')}`);
  } catch (error) {
    console.error('Error processing .txt file:', error);
  }

  // Example 2: Processing a .md file
  console.log('\n=== .md File Processing Demo ===');
  
  const mdContent = `# FocusRead Documentation

This is a **markdown** file with various formatting.

## Features

- Speed reading with anchored letters
- File upload support for .txt and .md files
- Paragraph synthesis stops

### Technical Details

The system processes text at speeds up to 800 WPM.`;

  const mdBlob = new Blob([mdContent], { type: 'text/markdown' });
  const mdFile = new File([mdBlob], 'readme.md', { type: 'text/markdown' });
  
  try {
    const mdResult = await processor.processFile(mdFile);
    console.log('Processed .md file:');
    console.log(`- Total words: ${mdResult.totalWords}`);
    console.log(`- Paragraphs: ${mdResult.paragraphs.length}`);
    console.log(`- First few words: ${mdResult.words.slice(0, 5).map(w => w.text).join(', ')}`);
  } catch (error) {
    console.error('Error processing .md file:', error);
  }

  // Example 3: Error handling - unsupported file type
  console.log('\n=== Error Handling Demo ===');
  
  const pdfBlob = new Blob(['fake pdf content'], { type: 'application/pdf' });
  const pdfFile = new File([pdfBlob], 'document.pdf', { type: 'application/pdf' });
  
  try {
    await processor.processFile(pdfFile);
  } catch (error) {
    console.log('Expected error for unsupported file type:', error.message);
  }

  // Example 4: File without MIME type (extension-based detection)
  console.log('\n=== Extension-based Detection Demo ===');
  
  const noMimeBlob = new Blob(['Text without MIME type'], { type: '' });
  const noMimeFile = new File([noMimeBlob], 'test.txt', { type: '' });
  
  try {
    const noMimeResult = await processor.processFile(noMimeFile);
    console.log('Processed file without MIME type:');
    console.log(`- Total words: ${noMimeResult.totalWords}`);
    console.log(`- Words: ${noMimeResult.words.map(w => w.text).join(', ')}`);
  } catch (error) {
    console.error('Error processing file without MIME type:', error);
  }
}

// Validation functions to verify the implementation
export function validateFileUploadImplementation() {
  const processor = new TextProcessor();
  
  console.log('=== Implementation Validation ===');
  
  // Check if the required methods exist
  const hasProcessFile = typeof processor.processFile === 'function';
  console.log(`✓ processFile method exists: ${hasProcessFile}`);
  
  // Verify the method signature
  const processFileLength = processor.processFile.length;
  console.log(`✓ processFile accepts ${processFileLength} parameter(s)`);
  
  // Check if it returns a Promise
  const testBlob = new Blob(['test'], { type: 'text/plain' });
  const testFile = new File([testBlob], 'test.txt', { type: 'text/plain' });
  const result = processor.processFile(testFile);
  const isPromise = result instanceof Promise;
  console.log(`✓ processFile returns Promise: ${isPromise}`);
  
  console.log('\nImplementation validation complete!');
}