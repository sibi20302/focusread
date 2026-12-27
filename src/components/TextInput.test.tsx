import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import TextInput from './TextInput';

// Mock the TextProcessor
vi.mock('../services/TextProcessor', () => ({
  TextProcessor: vi.fn().mockImplementation(() => ({
    processText: vi.fn().mockReturnValue({
      words: [{ text: 'test', anchorIndex: 1, paragraphId: 0, position: 0 }],
      paragraphs: [{ id: 0, startWordIndex: 0, endWordIndex: 0, text: 'test' }],
      totalWords: 1
    }),
    processFile: vi.fn().mockResolvedValue({
      words: [{ text: 'file', anchorIndex: 1, paragraphId: 0, position: 0 }],
      paragraphs: [{ id: 0, startWordIndex: 0, endWordIndex: 0, text: 'file' }],
      totalWords: 1
    })
  }))
}));

describe('TextInput Component', () => {
  it('renders text input area and file upload section', () => {
    render(<TextInput />);
    
    expect(screen.getByLabelText(/paste your text here/i)).toBeInTheDocument();
    expect(screen.getByText(/or upload a file/i)).toBeInTheDocument();
    expect(screen.getByText(/click to upload or drag and drop/i)).toBeInTheDocument();
  });

  it('processes text when submit button is clicked', async () => {
    const onTextProcessed = vi.fn();
    render(<TextInput onTextProcessed={onTextProcessed} />);
    
    const textarea = screen.getByLabelText(/paste your text here/i);
    const submitButton = screen.getByText(/process text/i);
    
    fireEvent.change(textarea, { target: { value: 'test text' } });
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(onTextProcessed).toHaveBeenCalledWith({
        words: [{ text: 'test', anchorIndex: 1, paragraphId: 0, position: 0 }],
        paragraphs: [{ id: 0, startWordIndex: 0, endWordIndex: 0, text: 'test' }],
        totalWords: 1
      });
    });
  });

  it('shows error when trying to process empty text', async () => {
    const onError = vi.fn();
    render(<TextInput onError={onError} />);
    
    const submitButton = screen.getByText(/process text/i);
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith('Please enter some text to process.');
    });
  });

  it('handles file upload', async () => {
    const onTextProcessed = vi.fn();
    render(<TextInput onTextProcessed={onTextProcessed} />);
    
    const fileInput = screen.getByRole('button', { hidden: true });
    const file = new File(['test file content'], 'test.txt', { type: 'text/plain' });
    
    // Simulate file selection
    Object.defineProperty(fileInput, 'files', {
      value: [file],
      writable: false,
    });
    
    fireEvent.change(fileInput);
    
    await waitFor(() => {
      expect(onTextProcessed).toHaveBeenCalledWith({
        words: [{ text: 'file', anchorIndex: 1, paragraphId: 0, position: 0 }],
        paragraphs: [{ id: 0, startWordIndex: 0, endWordIndex: 0, text: 'file' }],
        totalWords: 1
      });
    });
  });

  it('shows processing indicator when processing', async () => {
    render(<TextInput />);
    
    const textarea = screen.getByLabelText(/paste your text here/i);
    const submitButton = screen.getByText(/process text/i);
    
    fireEvent.change(textarea, { target: { value: 'test text' } });
    fireEvent.click(submitButton);
    
    // Should show processing state briefly
    expect(screen.getByText(/processing.../i)).toBeInTheDocument();
  });

  it('disables inputs during processing', async () => {
    render(<TextInput />);
    
    const textarea = screen.getByLabelText(/paste your text here/i);
    const submitButton = screen.getByText(/process text/i);
    
    fireEvent.change(textarea, { target: { value: 'test text' } });
    fireEvent.click(submitButton);
    
    // Inputs should be disabled during processing
    expect(textarea).toBeDisabled();
    expect(submitButton).toBeDisabled();
  });

  it('handles drag and drop events', () => {
    render(<TextInput />);
    
    const dropZone = screen.getByText(/click to upload or drag and drop/i).closest('div');
    
    // Test drag enter
    fireEvent.dragEnter(dropZone!);
    expect(screen.getByText(/drop your file here/i)).toBeInTheDocument();
    
    // Test drag leave
    fireEvent.dragLeave(dropZone!);
    expect(screen.getByText(/click to upload or drag and drop/i)).toBeInTheDocument();
  });

  it('shows supported file formats information', () => {
    render(<TextInput />);
    
    expect(screen.getByText(/supported file formats/i)).toBeInTheDocument();
    expect(screen.getByText(/\.txt/)).toBeInTheDocument();
    expect(screen.getByText(/\.md/)).toBeInTheDocument();
    expect(screen.getByText(/files are processed locally/i)).toBeInTheDocument();
  });
});