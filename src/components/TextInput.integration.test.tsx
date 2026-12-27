import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import TextInput from './TextInput';

describe('TextInput Integration Tests', () => {
  it('integrates with TextProcessor to process real text', async () => {
    const onTextProcessed = vi.fn();
    render(<TextInput onTextProcessed={onTextProcessed} />);
    
    const textarea = screen.getByLabelText(/paste your text here/i);
    const submitButton = screen.getByText(/process text/i);
    
    // Enter real text that should be processed
    const testText = "Hello world! This is a test paragraph.\n\nThis is another paragraph with multiple words.";
    fireEvent.change(textarea, { target: { value: testText } });
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(onTextProcessed).toHaveBeenCalled();
      const processedResult = onTextProcessed.mock.calls[0][0];
      
      // Verify the structure of processed text
      expect(processedResult).toHaveProperty('words');
      expect(processedResult).toHaveProperty('paragraphs');
      expect(processedResult).toHaveProperty('totalWords');
      
      // Should have multiple words
      expect(processedResult.words.length).toBeGreaterThan(5);
      
      // Should have multiple paragraphs
      expect(processedResult.paragraphs.length).toBe(2);
      
      // Each word should have required properties
      processedResult.words.forEach((word: any) => {
        expect(word).toHaveProperty('text');
        expect(word).toHaveProperty('anchorIndex');
        expect(word).toHaveProperty('paragraphId');
        expect(word).toHaveProperty('position');
      });
    });
  });

  it('handles file processing with real TextProcessor', async () => {
    const onTextProcessed = vi.fn();
    const onError = vi.fn();
    render(<TextInput onTextProcessed={onTextProcessed} onError={onError} />);
    
    // Create a mock file
    const fileContent = "This is file content.\n\nSecond paragraph in file.";
    const file = new File([fileContent], 'test.txt', { type: 'text/plain' });
    
    // Get the hidden file input
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    
    // Mock the file selection
    Object.defineProperty(fileInput, 'files', {
      value: [file],
      writable: false,
    });
    
    fireEvent.change(fileInput);
    
    await waitFor(() => {
      expect(onTextProcessed).toHaveBeenCalled();
      const processedResult = onTextProcessed.mock.calls[0][0];
      
      // Should process file content correctly
      expect(processedResult.words.length).toBeGreaterThan(0);
      expect(processedResult.paragraphs.length).toBe(2);
    }, { timeout: 3000 });
  });

  it('handles empty text gracefully', async () => {
    const onError = vi.fn();
    render(<TextInput onError={onError} />);
    
    const submitButton = screen.getByText(/process text/i);
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith('Please enter some text to process.');
    });
  });

  it('shows processing state during text processing', async () => {
    render(<TextInput />);
    
    const textarea = screen.getByLabelText(/paste your text here/i);
    const submitButton = screen.getByText(/process text/i);
    
    fireEvent.change(textarea, { target: { value: 'Test text' } });
    fireEvent.click(submitButton);
    
    // Should show processing indicator
    expect(screen.getByText(/processing.../i)).toBeInTheDocument();
    
    // Wait for processing to complete
    await waitFor(() => {
      expect(screen.queryByText(/processing.../i)).not.toBeInTheDocument();
    });
  });
});