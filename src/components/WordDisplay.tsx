/**
 * WordDisplay component - True focus-first word rendering
 * 
 * The word is THE product. Everything else fades away.
 * Anchor letter is optically centered, not the word.
 * Zero motion - words hard-replace with no animation.
 * 
 * Requirements: 2.1, 2.3, 2.4, 2.5, 2.6, 4.2
 */
import React, { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store';

const WordDisplay: React.FC = () => {
  const displayRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const [charWidth, setCharWidth] = useState(0);
  
  // Get state from store
  const {
    processedText,
    currentWordIndex,
    isPlaying,
    showParagraphSynthesis,
    userSettings,
    getCurrentWord,
    isReadingMode
  } = useAppStore();

  // Get current word for display
  const currentWordText = getCurrentWord();

  // Calculate proper content-sized font (not UI-sized)
  const getFontSize = () => {
    if (isReadingMode) {
      // True content sizing: minimum 96px, scales with viewport
      return `clamp(96px, 12vw, 160px)`;
    } else {
      // Normal mode: still large but not overwhelming
      return `clamp(48px, 8vw, 96px)`;
    }
  };

  // Measure character width for anchor positioning
  useEffect(() => {
    if (wordRef.current && currentWordText) {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Use the same font as the display - extract numeric value from clamp
        const fontSize = isReadingMode ? 128 : 72; // Use average of clamp range
        ctx.font = `${fontSize}px system-ui, -apple-system, sans-serif`;
        const metrics = ctx.measureText('M'); // Use 'M' as average character width
        setCharWidth(metrics.width);
      }
    }
  }, [currentWordText, isReadingMode, userSettings.fontSize]);

  // Calculate anchor offset to center the anchor letter
  const getAnchorOffset = () => {
    if (!processedText || !currentWordText || !charWidth) return 0;
    
    const word = processedText.words[currentWordIndex];
    if (!word) return 0;
    
    // Calculate precise character positions
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return 0;
    
    const fontSize = isReadingMode ? 128 : 72;
    ctx.font = `${fontSize}px system-ui, -apple-system, sans-serif`;
    
    // Measure text up to anchor position
    const preAnchorText = word.text.substring(0, word.anchorIndex);
    const preAnchorWidth = ctx.measureText(preAnchorText).width;
    
    // Measure anchor character
    const anchorChar = word.text[word.anchorIndex];
    const anchorWidth = ctx.measureText(anchorChar).width;
    
    // Calculate anchor center position
    const anchorCenter = preAnchorWidth + (anchorWidth / 2);
    
    // Calculate word center
    const totalWordWidth = ctx.measureText(word.text).width;
    const wordCenter = totalWordWidth / 2;
    
    // Return offset to center the anchor letter
    return wordCenter - anchorCenter;
  };

  return (
    <div className={`word-display-container w-full h-full flex flex-col ${
      isReadingMode ? 'fixed inset-0' : 'relative'
    }`}>
      {/* Main display area - Full viewport, perfectly centered */}
      <div
        ref={displayRef}
        className="word-display-area bg-black text-white font-light overflow-hidden relative"
        style={{ 
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: getFontSize(),
          fontFamily: 'system-ui, -apple-system, sans-serif',
          letterSpacing: '0.02em'
        }}
        role="main"
        aria-label="Word display area"
        aria-live="polite"
        aria-atomic="true"
      >
        {/* Fixed Anchor Guide Lines - Always visible and stationary */}
        {processedText && currentWordText && !showParagraphSynthesis && (
          <>
            {/* Top guide line */}
            <div 
              className="absolute bg-white opacity-25"
              style={{
                left: '50%',
                top: '45%',
                width: '32px',
                height: '1px',
                transform: 'translateX(-50%)',
                pointerEvents: 'none'
              }}
            />
            
            {/* Bottom guide line */}
            <div 
              className="absolute bg-white opacity-25"
              style={{
                left: '50%',
                top: '55%',
                width: '32px',
                height: '1px',
                transform: 'translateX(-50%)',
                pointerEvents: 'none'
              }}
            />
          </>
        )}

        {/* The Word - Anchor letter optically centered, NO TRANSITIONS */}
        {processedText && currentWordText && !showParagraphSynthesis && (
          <div 
            ref={wordRef}
            className="word-container select-none"
            style={{
              transform: `translateX(${getAnchorOffset()}px)`,
              // NO TRANSITIONS - immediate replacement
            }}
          >
            <div className="current-word leading-none whitespace-nowrap">
              {(() => {
                const word = processedText.words[currentWordIndex];
                if (!word) return currentWordText;
                
                const preAnchor = word.text.substring(0, word.anchorIndex);
                const anchor = word.text[word.anchorIndex];
                const postAnchor = word.text.substring(word.anchorIndex + 1);
                
                return (
                  <>
                    <span className="text-white opacity-95">{preAnchor}</span>
                    <span className="text-red-500 font-medium">{anchor}</span>
                    <span className="text-white opacity-95">{postAnchor}</span>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* Default state when no text is loaded */}
        {!processedText && (
          <div className="text-gray-500 text-center select-none">
            <div className="text-6xl font-light mb-8 opacity-60">Ready</div>
            <div className="text-2xl font-light opacity-40">
              Load text to begin
            </div>
          </div>
        )}

        {/* Paused state - minimal hint */}
        {processedText && !isPlaying && !showParagraphSynthesis && !isReadingMode && (
          <div className="absolute bottom-12 left-1/2 transform -translate-x-1/2">
            <div className="text-gray-500 text-lg font-light opacity-50 text-center">
              Press Space to continue
            </div>
          </div>
        )}
      </div>

      {/* Progress bar - Only visible when not in reading mode */}
      {processedText && !isReadingMode && (
        <div className="progress-bar bg-gray-900 h-1 relative flex-shrink-0">
          <div
            className="progress-fill bg-red-500 h-full"
            style={{
              width: `${((currentWordIndex + 1) / processedText.totalWords) * 100}%`,
              // NO TRANSITIONS on progress bar either
            }}
            role="progressbar"
            aria-valuenow={currentWordIndex + 1}
            aria-valuemin={0}
            aria-valuemax={processedText.totalWords}
            aria-label={`Reading progress: ${currentWordIndex + 1} of ${processedText.totalWords} words`}
          />
        </div>
      )}

      {/* Status bar - Only visible when not in reading mode */}
      {processedText && !isReadingMode && (
        <div className="status-bar bg-black border-t border-gray-800 text-white text-sm px-6 py-2 flex justify-between items-center flex-shrink-0">
          <div className="reading-status flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className={`status-indicator w-2 h-2 rounded-full ${
                isPlaying ? 'bg-green-500' : 'bg-gray-500'
              }`} />
              <span className="font-light">{isPlaying ? 'Reading' : 'Paused'}</span>
            </div>
          </div>
          
          <div className="word-counter text-gray-400 font-light">
            {currentWordIndex + 1} of {processedText.totalWords}
          </div>
        </div>
      )}
    </div>
  );
};

export default WordDisplay;