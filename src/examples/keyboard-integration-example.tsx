// Complete integration example showing global keyboard shortcuts in action
import React, { useState, useEffect } from 'react';
import { useGlobalKeyboardShortcuts } from '../hooks';
import { SpeedController } from '../services/SpeedController';
import { SessionManager } from '../services/SessionManager';
import { useAppStore } from '../store';
import { ProcessedText, Word, Paragraph } from '../types';

// Sample data for demonstration
const createSampleText = (): ProcessedText => {
  const words: Word[] = [];
  const sampleWords = [
    'The', 'quick', 'brown', 'fox', 'jumps', 'over', 'the', 'lazy', 'dog',
    'This', 'is', 'a', 'sample', 'text', 'for', 'testing', 'keyboard', 'shortcuts',
    'Press', 'spacebar', 'to', 'play', 'or', 'pause', 'reading',
    'Use', 'arrow', 'keys', 'to', 'navigate', 'through', 'words'
  ];

  sampleWords.forEach((word, index) => {
    words.push({
      text: word,
      anchorIndex: Math.floor(word.length * 0.35),
      paragraphId: Math.floor(index / 9),
      position: index
    });
  });

  const paragraphs: Paragraph[] = [
    { id: 0, startWordIndex: 0, endWordIndex: 8, text: 'The quick brown fox jumps over the lazy dog.' },
    { id: 1, startWordIndex: 9, endWordIndex: 17, text: 'This is a sample text for testing keyboard shortcuts.' },
    { id: 2, startWordIndex: 18, endWordIndex: 24, text: 'Press spacebar to play or pause reading.' },
    { id: 3, startWordIndex: 25, endWordIndex: 31, text: 'Use arrow keys to navigate through words.' }
  ];

  return {
    words,
    paragraphs,
    totalWords: words.length
  };
};

export const KeyboardIntegrationExample: React.FC = () => {
  const [speedController] = useState(() => new SpeedController());
  const [sessionManager] = useState(() => new SessionManager());
  const [eventLog, setEventLog] = useState<string[]>([]);
  
  const {
    isPlaying,
    currentWordIndex,
    processedText,
    setProcessedText,
    setCurrentWordIndex,
    setIsPlaying
  } = useAppStore();

  // Initialize sample text
  useEffect(() => {
    const sampleText = createSampleText();
    setProcessedText(sampleText);
    setCurrentWordIndex(0);
  }, [setProcessedText, setCurrentWordIndex]);

  // Set up speed controller callbacks
  useEffect(() => {
    speedController.onPlayStateChange((playing) => {
      setIsPlaying(playing);
      addToLog(`Speed controller: ${playing ? 'Playing' : 'Paused'}`);
    });
  }, [speedController, setIsPlaying]);

  // Initialize global keyboard shortcuts
  const { enableKeyboardShortcuts, disableKeyboardShortcuts, isKeyboardEnabled } = useGlobalKeyboardShortcuts({
    speedController,
    sessionManager,
    onNavigate: (direction, wordCount) => {
      addToLog(`Navigation: ${direction} ${wordCount} words (index: ${currentWordIndex})`);
    }
  });

  const addToLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setEventLog(prev => [`[${timestamp}] ${message}`, ...prev.slice(0, 9)]);
  };

  const handleManualPlayPause = () => {
    if (isPlaying) {
      speedController.pause();
    } else {
      speedController.play();
    }
    addToLog('Manual play/pause button clicked');
  };

  const handleManualNavigation = (direction: 'backward' | 'forward') => {
    if (!processedText) return;
    
    const wordCount = 5;
    const newIndex = direction === 'backward' 
      ? Math.max(0, currentWordIndex - wordCount)
      : Math.min(processedText.totalWords - 1, currentWordIndex + wordCount);
    
    setCurrentWordIndex(newIndex);
    sessionManager.saveProgress(newIndex);
    addToLog(`Manual navigation: ${direction} ${wordCount} words`);
  };

  const toggleKeyboardShortcuts = () => {
    if (isKeyboardEnabled()) {
      disableKeyboardShortcuts();
      addToLog('Keyboard shortcuts disabled');
    } else {
      enableKeyboardShortcuts();
      addToLog('Keyboard shortcuts enabled');
    }
  };

  const currentWord = processedText?.words[currentWordIndex];
  const progress = processedText ? Math.round((currentWordIndex / processedText.totalWords) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto p-6 bg-gray-900 text-white rounded-lg">
      <h2 className="text-2xl font-bold mb-6 text-center">
        Global Keyboard Shortcuts Integration Demo
      </h2>

      {/* Status Display */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-800 p-4 rounded-lg text-center">
          <div className="text-lg font-bold text-blue-400">
            {isPlaying ? '▶️ Playing' : '⏸️ Paused'}
          </div>
          <div className="text-sm text-gray-400">Playback State</div>
        </div>
        
        <div className="bg-gray-800 p-4 rounded-lg text-center">
          <div className="text-lg font-bold text-green-400">
            {currentWordIndex + 1} / {processedText?.totalWords || 0}
          </div>
          <div className="text-sm text-gray-400">Word Position ({progress}%)</div>
        </div>
        
        <div className="bg-gray-800 p-4 rounded-lg text-center">
          <div className="text-lg font-bold text-purple-400">
            {isKeyboardEnabled() ? '✅ Enabled' : '❌ Disabled'}
          </div>
          <div className="text-sm text-gray-400">Keyboard Shortcuts</div>
        </div>
      </div>

      {/* Current Word Display */}
      {currentWord && (
        <div className="bg-black p-8 rounded-lg mb-6 text-center">
          <div className="text-4xl font-mono">
            <span className="text-white">{currentWord.text.substring(0, currentWord.anchorIndex)}</span>
            <span className="text-red-500 font-bold">{currentWord.text[currentWord.anchorIndex]}</span>
            <span className="text-white">{currentWord.text.substring(currentWord.anchorIndex + 1)}</span>
          </div>
          <div className="text-sm text-gray-400 mt-2">
            Current word (anchor letter in red)
          </div>
        </div>
      )}

      {/* Manual Controls */}
      <div className="flex justify-center space-x-4 mb-6">
        <button
          onClick={() => handleManualNavigation('backward')}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          disabled={currentWordIndex === 0}
        >
          ⬅️ Back 5
        </button>
        
        <button
          onClick={handleManualPlayPause}
          className="px-6 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
        >
          {isPlaying ? '⏸️ Pause' : '▶️ Play'}
        </button>
        
        <button
          onClick={() => handleManualNavigation('forward')}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          disabled={!processedText || currentWordIndex >= processedText.totalWords - 1}
        >
          Forward 5 ➡️
        </button>
        
        <button
          onClick={toggleKeyboardShortcuts}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
        >
          {isKeyboardEnabled() ? 'Disable' : 'Enable'} Shortcuts
        </button>
      </div>

      {/* Keyboard Shortcuts Help */}
      <div className="bg-gray-800 p-4 rounded-lg mb-6">
        <h3 className="text-lg font-semibold mb-3">Global Keyboard Shortcuts:</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="flex items-center">
            <kbd className="px-2 py-1 bg-gray-700 rounded mr-2">Space</kbd>
            <span>Play/Pause (Req 5.1)</span>
          </div>
          <div className="flex items-center">
            <kbd className="px-2 py-1 bg-gray-700 rounded mr-2">←</kbd>
            <span>Back 5 words (Req 5.2)</span>
          </div>
          <div className="flex items-center">
            <kbd className="px-2 py-1 bg-gray-700 rounded mr-2">→</kbd>
            <span>Forward 5 words (Req 5.3)</span>
          </div>
        </div>
        <div className="mt-3 text-xs text-gray-400">
          • Works throughout the application
          • Respects input field focus
          • Can be programmatically controlled
        </div>
      </div>

      {/* Event Log */}
      <div className="bg-gray-800 p-4 rounded-lg">
        <h3 className="text-lg font-semibold mb-3">Event Log:</h3>
        <div className="space-y-1 max-h-48 overflow-y-auto">
          {eventLog.length === 0 ? (
            <div className="text-gray-500 text-sm">No events yet. Try using keyboard shortcuts or manual controls.</div>
          ) : (
            eventLog.map((event, index) => (
              <div key={index} className="text-sm font-mono text-gray-300">
                {event}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Test Input Field */}
      <div className="mt-6 bg-gray-800 p-4 rounded-lg">
        <h3 className="text-lg font-semibold mb-3">Test Input Field:</h3>
        <input
          type="text"
          placeholder="Type here - keyboard shortcuts should not interfere"
          className="w-full p-2 bg-gray-700 text-white rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
        />
        <div className="text-xs text-gray-400 mt-2">
          Keyboard shortcuts should not interfere when typing in this field.
        </div>
      </div>
    </div>
  );
};

export default KeyboardIntegrationExample;