// TextInput component - Zen-focused text input and file uploads
import React, { useMemo, useState, useRef } from 'react';
import { TextProcessor } from '../services/TextProcessor';
import { ProcessedText } from '../models';
import { useAppStore } from '../store';
import { ErrorHandler, safeAsync } from '../utils/errorHandler';

interface TextInputProps {
  onTextProcessed?: (processedText: ProcessedText) => void;
  onError?: (error: string) => void;
}

const TextInput: React.FC<TextInputProps> = ({ onTextProcessed, onError }) => {
  const [textInput, setTextInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const processor = useMemo(() => new TextProcessor(), []);

  // Get store actions
  const { setOriginalText, setProcessedText } = useAppStore();

  const handleTextSubmit = async () => {
    if (!textInput.trim()) {
      onError?.('Please enter some text to process.');
      return;
    }

    setIsProcessing(true);
    
    const result = await safeAsync(
      () => Promise.resolve(processor.processText(textInput)),
      (error) => ErrorHandler.createTextProcessingError(error, { inputLength: textInput.length })
    );

    setIsProcessing(false);

    if (result.success) {
      if (result.data.totalWords === 0) {
        onError?.('There are no words to read in that text.');
        return;
      }
      // Update store
      setOriginalText(textInput);
      setProcessedText(result.data);
      
      // Call callback for parent component
      onTextProcessed?.(result.data);
    } else {
      onError?.(result.error.userMessage);
    }
  };

  const handleFileUpload = async (file: File) => {
    setIsProcessing(true);
    
    const result = await safeAsync(
      () => processor.processFile(file),
      (error) => ErrorHandler.createFileUploadError(error, file.name)
    );

    setIsProcessing(false);

    if (result.success) {
      if (result.data.totalWords === 0) {
        onError?.(`There are no words to read in "${file.name}".`);
        return;
      }
      // Update store
      setOriginalText(result.data.paragraphs.map((p) => p.text).join('\n\n'));
      setProcessedText(result.data);
      
      // Call callback for parent component
      onTextProcessed?.(result.data);
      setTextInput(''); // Clear text input when file is processed
    } else {
      onError?.(result.error.userMessage);
    }
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
    // Lets the same file be picked again after an error
    event.target.value = '';
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = Array.from(e.dataTransfer.files);
    const file = files[0];
    
    if (file) {
      handleFileUpload(file);
    }
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="p-2 sm:p-8 bg-black text-white">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-light mb-2 tracking-wide">Begin Reading</h2>
        <p className="text-gray-400 font-light">Add your text to start speed reading</p>
      </div>
      
      {/* Text Area Input */}
      <div className="mb-8">
        <label htmlFor="text-input" className="block text-sm font-light mb-3 text-gray-300">
          Paste your text:
        </label>
        <textarea
          id="text-input"
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder="Enter or paste your text here..."
          className="w-full h-40 p-4 bg-gray-900 border border-gray-700 rounded text-white placeholder-gray-500 resize-none focus:outline-none focus:ring-1 focus:ring-white focus:border-white transition-all font-light"
          disabled={isProcessing}
        />
        <div className="mt-4 text-center">
          <button
            onClick={handleTextSubmit}
            disabled={isProcessing || !textInput.trim()}
            className="px-8 py-3 bg-white text-black rounded font-medium hover:bg-gray-100 disabled:bg-gray-700 disabled:text-gray-400 disabled:cursor-not-allowed transition-all"
          >
            {isProcessing ? 'Processing...' : 'Start Reading'}
          </button>
        </div>
      </div>

      {/* Divider */}
      <div className="flex items-center mb-8">
        <div className="flex-1 h-px bg-gray-800"></div>
        <div className="px-4 text-gray-500 text-sm font-light">or</div>
        <div className="flex-1 h-px bg-gray-800"></div>
      </div>

      {/* File Upload Area */}
      <div className="mb-6">
        <label htmlFor="file-input" className="block text-sm font-light mb-3 text-gray-300">
          Upload a file:
        </label>
        
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-all cursor-pointer ${
            dragActive
              ? 'border-white bg-gray-900'
              : 'border-gray-700 hover:border-gray-600 hover:bg-gray-900'
          } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          role="button"
          tabIndex={0}
          aria-label="Upload a .txt or .md file"
          onClick={!isProcessing ? openFileDialog : undefined}
          onKeyDown={(e) => {
            if (!isProcessing && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              openFileDialog();
            }
          }}
        >
          <div className="flex flex-col items-center">
            <svg
              className="w-12 h-12 text-gray-500 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <p className="text-lg font-light mb-2">
              {dragActive ? 'Drop your file here' : 'Click to upload or drag and drop'}
            </p>
            <p className="text-sm text-gray-500 font-light">
              .txt and .md files supported
            </p>
          </div>
        </div>

        <input
          id="file-input"
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,text/plain,text/markdown"
          onChange={handleFileInputChange}
          className="hidden"
          disabled={isProcessing}
        />
      </div>

      {/* Processing Indicator */}
      {isProcessing && (
        <div className="flex items-center justify-center p-6 bg-gray-900 border border-gray-700 rounded-lg">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
          <span className="text-white font-light">Processing...</span>
        </div>
      )}

      {/* Minimal Info */}
      <div className="mt-8 text-center">
        <p className="text-xs text-gray-600 font-light">
          All processing happens locally in your browser
        </p>
      </div>
    </div>
  );
};

export default TextInput;