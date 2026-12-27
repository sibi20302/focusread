import { useEffect, useState } from 'react';
import TextInput from './components/TextInput';
import WordDisplay from './components/WordDisplay';
import Controls from './components/Controls';
import { useAppStore } from './store';
import { useGlobalKeyboardShortcuts, useReadingClock } from './hooks';
import { SpeedController } from './services/SpeedController';
import { FocusReadError } from './utils/errorHandler';

const HIDE_OVERLAY_AFTER_MS = 2000;

function App() {
  const {
    processedText,
    isPlaying,
    currentSpeed,
    currentWordIndex,
    showParagraphSynthesis,
    currentParagraph,
    currentError,
    isReadingMode,
    resetText,
    togglePlayback,
    navigateByWords,
    resumeFromSynthesis,
    clearError,
    handleError,
    setReadingMode,
    isAtDocumentEnd
  } = useAppStore();

  const [speedController] = useState(() => {
    const controller = new SpeedController();
    controller.setSpeed(useAppStore.getState().currentSpeed);
    return controller;
  });
  const [showOverlay, setShowOverlay] = useState(false);

  useGlobalKeyboardShortcuts();
  useReadingClock();

  // Playing hides everything but the word
  useEffect(() => {
    setReadingMode(isPlaying);
    if (!isPlaying) setShowOverlay(false);
  }, [isPlaying, setReadingMode]);

  // Moving the mouse while reading brings the speed and progress back briefly
  useEffect(() => {
    if (!isReadingMode) return;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const onMouseMove = () => {
      setShowOverlay(true);
      clearTimeout(timer);
      timer = setTimeout(() => setShowOverlay(false), HIDE_OVERLAY_AFTER_MS);
    };

    document.addEventListener('mousemove', onMouseMove);
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      clearTimeout(timer);
    };
  }, [isReadingMode]);

  const handleReset = () => {
    resetText();
    clearError();
  };

  const handleNavigation = (direction: 'forward' | 'backward', wordCount: number) => {
    navigateByWords(direction === 'forward' ? wordCount : -wordCount);
  };

  // Reading Mode: Pure focus on the word
  if (isReadingMode && processedText && !showParagraphSynthesis) {
    return (
      <div
        className="fixed inset-0 bg-black flex items-center justify-center overflow-hidden"
        // Phones have no Space bar, so a tap pauses
        onClick={togglePlayback}
      >
        {/* Pure Word Display - Perfectly Centered */}
        <WordDisplay />
        
        {/* Subtle UI Overlay - Only visible on mouse movement */}
        <div className={`fixed inset-0 pointer-events-none transition-opacity duration-500 ${
          showOverlay ? 'opacity-100' : 'opacity-0'
        }`}>
          {/* Minimal Progress Indicator - Top */}
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gray-900">
            <div 
              className="h-full bg-red-500 transition-all duration-200"
              style={{ width: `${((currentWordIndex + 1) / processedText.totalWords) * 100}%` }}
            />
          </div>
          
          {/* Minimal Speed Indicator - Top Right */}
          <div className="absolute top-2 right-2 text-white text-xs opacity-60">
            {currentSpeed} WPM
          </div>
          
          {/* Minimal Word Counter - Bottom */}
          <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 text-white text-xs opacity-60">
            {currentWordIndex + 1} / {processedText.totalWords}
          </div>
          
          {/* Exit Reading Mode Hint - Top Left */}
          <div className="absolute top-2 left-2 text-white text-xs opacity-60">
            Space or tap to pause
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
      {/* Header - Hidden in reading mode */}
      {!isReadingMode && (
        <div className="bg-black border-b border-gray-800 px-4 sm:px-6 py-3 flex-shrink-0">
          <div className="max-w-6xl mx-auto flex justify-between items-center">
            <div>
              <h1 className="text-xl font-light tracking-wide">FocusRead</h1>
              <p className="text-xs text-gray-400 font-light">Speed Reading</p>
            </div>
            
            {processedText && (
              <div className="flex items-center space-x-4">
                <div className="hidden sm:block text-xs text-gray-400 space-x-3">
                  <span className="inline-block">
                    <kbd className="px-1.5 py-0.5 bg-gray-900 rounded text-xs border border-gray-700">Space</kbd> Play/Pause
                  </span>
                  <span className="inline-block">
                    <kbd className="px-1.5 py-0.5 bg-gray-900 rounded text-xs border border-gray-700">←→</kbd> Navigate
                  </span>
                </div>
                
                <button
                  onClick={handleReset}
                  className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 rounded text-xs transition-colors border border-gray-700"
                >
                  New Text
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content - Flex container that fills remaining space */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Error Display */}
        {currentError && !isReadingMode && (
          <div className={`mx-6 mt-2 p-3 rounded border flex-shrink-0 ${
            currentError.severity === 'critical' ? 'bg-red-900/10 border-red-500/30 text-red-200' :
            currentError.severity === 'high' ? 'bg-red-800/10 border-red-400/30 text-red-200' :
            currentError.severity === 'medium' ? 'bg-yellow-800/10 border-yellow-400/30 text-yellow-200' :
            'bg-blue-800/10 border-blue-400/30 text-blue-200'
          }`}>
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center mb-1">
                  <span className="text-sm mr-2">
                    {currentError.severity === 'critical' ? '🚨' :
                     currentError.severity === 'high' ? '❌' :
                     currentError.severity === 'medium' ? '⚠️' : 'ℹ️'}
                  </span>
                  <h3 className="font-medium text-sm">
                    {currentError.severity === 'critical' ? 'Critical Error' :
                     currentError.severity === 'high' ? 'Error' :
                     currentError.severity === 'medium' ? 'Warning' : 'Information'}
                  </h3>
                </div>
                <p className="mb-1 text-sm">{currentError.userMessage}</p>
                {currentError.recoverable && (
                  <p className="text-xs opacity-75">
                    This error is recoverable. You can continue using the application.
                  </p>
                )}
              </div>
              <button
                onClick={clearError}
                className="ml-4 px-2 py-1 bg-gray-800 hover:bg-gray-700 rounded text-xs transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {!processedText ? (
          /* Text Input Phase */
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
            <div className="w-full max-w-2xl mx-auto">
              <TextInput
                onError={(message) => handleError(
                  new FocusReadError({
                    code: 'INPUT_ERROR',
                    message,
                    userMessage: message,
                    severity: 'medium',
                    recoverable: true
                  })
                )}
              />
            </div>
          </div>
        ) : (
          /* Reading Phase */
          <>
            {/* Word Display Area - Takes remaining space above controls */}
            <div className="flex-1 min-h-0 relative">
              <WordDisplay />
            </div>

            {/* Controls - Fixed bottom overlay, always visible */}
            {!isReadingMode && (
              <div className="flex-shrink-0">
                <Controls
                  speedController={speedController}
                  onNavigate={handleNavigation}
                />
              </div>
            )}
          </>
        )}

        {/* Paragraph Synthesis Overlay - Full screen overlay */}
        {showParagraphSynthesis && currentParagraph && (
          <div className="fixed inset-0 bg-black flex items-center justify-center z-50">
            <div className="max-w-4xl mx-auto p-6 sm:p-12 text-center">
              <div className="mb-12">
                <h2 className="text-3xl font-light text-white mb-4 tracking-wide">
                  {isAtDocumentEnd() ? 'Finished' : 'Paragraph Complete'}
                </h2>
                <p className="text-gray-400 font-light">
                  Take a moment to process what you've read
                </p>
              </div>
              
              <div className="mb-12 max-h-96 overflow-y-auto">
                <p className="text-xl leading-relaxed text-white font-light whitespace-pre-wrap">
                  {currentParagraph.text}
                </p>
              </div>
              
              <div>
                <button
                  onClick={resumeFromSynthesis}
                  className="px-8 py-4 bg-white text-black rounded font-medium text-lg hover:bg-gray-100 transition-colors"
                >
                  {isAtDocumentEnd() ? 'Back to text' : 'Continue'}
                </button>
                <p className="text-sm text-gray-400 mt-4 font-light">
                  {isAtDocumentEnd() ? 'Press Space to go back' : 'Press Space to continue'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
