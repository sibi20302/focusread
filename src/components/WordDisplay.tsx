/**
 * Shows one word with its anchor letter pinned to the centre of the screen.
 * The parts either side of the anchor take equal width, so the anchor cannot
 * move, whatever the word, font or window size.
 */
import React from 'react';
import { useAppStore } from '../store';
import { splitAtAnchor } from '../utils/tokenize';

// Rough width of the longer side of the word in em, used to shrink long words
// so they fit a phone instead of running off the edge.
const charWidth = (char: string) => {
  if (char.charCodeAt(0) > 0x2e7f) return 1.2; // CJK and emoji
  return /[MWmw@%]/.test(char) ? 1.05 : 0.66;
};
const sideWidth = (side: string) =>
  Array.from(side).reduce((total, char) => total + charWidth(char), 0);

const WordDisplay: React.FC = () => {
  const {
    processedText,
    currentWordIndex,
    isPlaying,
    showParagraphSynthesis,
    isReadingMode
  } = useAppStore();

  const word = processedText?.words[currentWordIndex];
  const showWord = word && !showParagraphSynthesis;
  const [before, anchor, after] = word ? splitAtAnchor(word.text, word.anchorIndex) : ['', '', ''];

  const baseSize = isReadingMode ? 'clamp(56px, 12vw, 160px)' : 'clamp(44px, 8vw, 96px)';
  const widest = Math.max(sideWidth(before), sideWidth(after)) + 0.5;
  const fontSize = `min(${baseSize}, calc((50vw - 12px) / ${widest.toFixed(2)}))`;

  return (
    <div className={`w-full h-full flex flex-col ${isReadingMode ? 'fixed inset-0' : 'relative'}`}>
      <div
        className="bg-black text-white font-light overflow-hidden relative flex-1 min-h-0 flex items-center justify-center"
        style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
        role="main"
        aria-label="Word display area"
        // Announcing hundreds of words a minute would bury a screen reader
        aria-live={isPlaying ? 'off' : 'polite'}
        aria-atomic="true"
      >
        {showWord && (
          <>
            <div className="absolute left-1/2 -translate-x-1/2 w-8 h-px bg-white opacity-25" style={{ top: 'calc(50% - 5rem)' }} />
            <div className="absolute left-1/2 -translate-x-1/2 w-8 h-px bg-white opacity-25" style={{ top: 'calc(50% + 5rem)' }} />
            <div
              className="current-word select-none leading-none whitespace-nowrap w-full flex items-baseline"
              style={{ fontSize }}
              data-testid="current-word"
            >
              <span className="flex-1 basis-0 min-w-0 text-right">{before}</span>
              <span className="text-red-500 font-medium" data-testid="anchor">{anchor}</span>
              <span className="flex-1 basis-0 min-w-0">{after}</span>
            </div>
          </>
        )}

        {!processedText && <div className="text-gray-400 text-2xl font-light">Load text to begin</div>}

        {processedText && !isPlaying && !showParagraphSynthesis && !isReadingMode && (
          <div className="absolute bottom-6 inset-x-0 text-gray-400 text-base font-light text-center">
            Press Space or Play to read
          </div>
        )}
      </div>

      {processedText && !isReadingMode && (
        <>
          <div className="bg-gray-900 h-1 flex-shrink-0">
            <div
              className="progress-fill bg-red-500 h-full"
              style={{ width: `${((currentWordIndex + 1) / processedText.totalWords) * 100}%` }}
              role="progressbar"
              aria-valuenow={currentWordIndex + 1}
              aria-valuemin={0}
              aria-valuemax={processedText.totalWords}
              aria-label={`Reading progress: ${currentWordIndex + 1} of ${processedText.totalWords} words`}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default WordDisplay;
