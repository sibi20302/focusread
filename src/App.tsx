import React, { useEffect, useRef, useState } from 'react';
import TextInput from './components/TextInput';
import WordDisplay from './components/WordDisplay';
import Controls from './components/Controls';
import { useAppStore } from './store';
import { useGlobalKeyboardShortcuts } from './hooks';
import { SpeedController } from './services/SpeedController';
import { SessionManager } from './services/SessionManager';
import { DisplayEngine } from './services/DisplayEngine';
import { ErrorHandler, FocusReadError } from './utils/errorHandler';

function App() {
  // Get state and actions from store
  const {
    processedText,
    isPlaying,
    currentSpeed,
    currentWordIndex,
    showParagraphSynthesis,
    currentParagraph,
    currentError,
    isReadingMode,
    setProcessedText,
    setOriginalText,
    resetText,
    setIsPlaying,
    setCurrentWordIndex,
    navigateByWords,
    resumeFromSynthesis,
    loadUserSettings,
    clearError,
    handleError,
    setReadingMode
  } = useAppStore();

  // Service instances
  const speedControllerRef = useRef<SpeedController | null>(null);
  const sessionManagerRef = useRef<SessionManager | null>(null);
  const displayEngineRef = useRef<DisplayEngine | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  
  // UI state for fade effects
  const [showUI, setShowUI] = useState(true);
  const [mouseActivity, setMouseActivity] = useState(false);
  const fadeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize services
  useEffect(() => {
    if (!speedControllerRef.current) {
      speedControllerRef.current = new SpeedController();
      speedControllerRef.current.setSpeed(currentSpeed);
    }
    
    if (!sessionManagerRef.current) {
      sessionManagerRef.current = new SessionManager();
    }

    if (!displayEngineRef.current) {
      displayEngineRef.current = new DisplayEngine();
    }

    // Load user settings on app start
    loadUserSettings();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [currentSpeed, loadUserSettings]);

  // Auto-enter reading mode when playing starts
  useEffect(() => {
    if (isPlaying && processedText && !showParagraphSynthesis) {
      setReadingMode(true);
      setShowUI(false);
    } else if (!isPlaying) {
      setReadingMode(false);
      setShowUI(true);
    }
  }, [isPlaying, processedText, showParagraphSynthesis, setReadingMode]);

  // Handle mouse movement for UI fade in reading mode
  useEffect(() => {
    const handleMouseMove = () => {
      if (isReadingMode && isPlaying) {
        setMouseActivity(true);
        setShowUI(true);
        
        // Clear existing timeout
        if (fadeTimeoutRef.current) {
          clearTimeout(fadeTimeoutRef.current);
        }
        
        // Set new timeout to fade UI
        fadeTimeoutRef.current = setTimeout(() => {
          setShowUI(false);
          setMouseActivity(false);
        }, 2000);
      }
    };

    const handleMouseStop = () => {
      if (isReadingMode && isPlaying) {
        // Immediate fade when mouse stops moving
        if (fadeTimeoutRef.current) {
          clearTimeout(fadeTimeoutRef.current);
        }
        fadeTimeoutRef.current = setTimeout(() => {
          setShowUI(false);
          setMouseActivity(false);
        }, 1000);
      }
    };

    if (isReadingMode) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseleave', handleMouseStop);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseStop);
      if (fadeTimeoutRef.current) {
        clearTimeout(fadeTimeoutRef.current);
      }
    };
  }, [isReadingMode, isPlaying]);

  // Set up global keyboard shortcuts
  const { enableKeyboardShortcuts, disableKeyboardShortcuts, isKeyboardEnabled } = useGlobalKeyboardShortcuts({
    speedController: speedControllerRef.current!,
    sessionManager: sessionManagerRef.current!,
    onNavigate: (direction, wordCount) => {
      const count = direction === 'forward' ? wordCount : -wordCount;
      navigateByWords(count);
    }
  });

  // Handle space key for reading experience (prevent page scroll)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Only handle space key in reading contexts
      if (event.code === 'Space' && processedText) {
        // Skip if user is typing in an input field
        const target = event.target as Element;
        const isInputElement = target && (
          target.tagName.toLowerCase() === 'input' ||
          target.tagName.toLowerCase() === 'textarea' ||
          target.tagName.toLowerCase() === 'select' ||
          target.getAttribute('contenteditable') === 'true'
        );
        
        if (!isInputElement) {
          event.preventDefault();
          event.stopPropagation();
          
          // Handle space key based on current state
          if (showParagraphSynthesis) {
            // Continue from paragraph synthesis
            resumeFromSynthesis();
          } else {
            // Toggle play/pause
            if (isPlaying) {
              speedControllerRef.current?.pause();
              setIsPlaying(false);
            } else {
              speedControllerRef.current?.play();
              setIsPlaying(true);
            }
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [processedText, showParagraphSynthesis, isPlaying, resumeFromSynthesis, setIsPlaying]);

  // Reading animation loop using requestAnimationFrame
  useEffect(() => {
    if (!isPlaying || !processedText || showParagraphSynthesis) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      return;
    }

    let lastWordTime = performance.now();

    const animate = (currentTime: number) => {
      const state = useAppStore.getState();
      const interval = speedControllerRef.current?.getInterval() || 200;
      
      if (currentTime - lastWordTime >= interval) {
        if (state.currentWordIndex < state.processedText!.totalWords - 1) {
          setCurrentWordIndex(state.currentWordIndex + 1);
          lastWordTime = currentTime;
        } else {
          // End of document reached
          setIsPlaying(false);
          return;
        }
      }
      
      // Continue animation if still playing
      if (state.isPlaying && !state.showParagraphSynthesis) {
        animationFrameRef.current = requestAnimationFrame(animate);
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [isPlaying, processedText, showParagraphSynthesis, setCurrentWordIndex, setIsPlaying]);

  // Update speed controller when speed changes
  useEffect(() => {
    if (speedControllerRef.current) {
      speedControllerRef.current.setSpeed(currentSpeed);
    }
  }, [currentSpeed]);

  const handleTextProcessed = (processed: any) => {
    try {
      setOriginalText(processed.originalText || '');
      setProcessedText(processed);
      clearError();
    } catch (error) {
      handleError(error instanceof Error ? error : new Error('Failed to process text'));
    }
  };

  const handleTextError = (errorMessage: string) => {
    handleError(new Error(errorMessage));
  };

  const handleReset = () => {
    try {
      resetText();
      setIsPlaying(false);
      setReadingMode(false);
      clearError();
    } catch (error) {
      handleError(error instanceof Error ? error : new Error('Failed to reset application'));
    }
  };

  const handleNavigation = (direction: 'forward' | 'backward', wordCount: number) => {
    const count = direction === 'forward' ? wordCount : -wordCount;
    navigateByWords(count);
  };

  // Reading Mode: Pure focus on the word
  if (isReadingMode && processedText && !showParagraphSynthesis) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center overflow-hidden">
        {/* Pure Word Display - Perfectly Centered */}
        <WordDisplay />
        
        {/* Subtle UI Overlay - Only visible on mouse movement */}
        <div className={`fixed inset-0 pointer-events-none transition-opacity duration-1000 ${
          showUI ? 'opacity-10' : 'opacity-0'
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
          <div className="absolute top-2 left-2 text-gray-500 text-xs opacity-40">
            Space to pause
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
      {/* Header - Hidden in reading mode */}
      {!isReadingMode && (
        <div className="bg-black border-b border-gray-800 px-6 py-3 flex-shrink-0">
          <div className="max-w-6xl mx-auto flex justify-between items-center">
            <div>
              <h1 className="text-xl font-light tracking-wide">FocusRead</h1>
              <p className="text-xs text-gray-500 font-light">Speed Reading</p>
            </div>
            
            {processedText && (
              <div className="flex items-center space-x-4">
                <div className="text-xs text-gray-400 space-x-3">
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
          <div className="flex-1 flex items-center justify-center p-6 min-h-0">
            <div className="w-full max-w-2xl">
              <TextInput 
                onTextProcessed={handleTextProcessed}
                onError={handleTextError}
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
                  speedController={speedControllerRef.current!}
                  onNavigate={handleNavigation}
                />
              </div>
            )}
          </>
        )}

        {/* Paragraph Synthesis Overlay - Full screen overlay */}
        {showParagraphSynthesis && currentParagraph && (
          <div className="fixed inset-0 bg-black flex items-center justify-center z-50">
            <div className="max-w-4xl mx-auto p-12 text-center">
              <div className="mb-12">
                <h2 className="text-3xl font-light text-white mb-4 tracking-wide">
                  Paragraph Complete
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
                  Continue
                </button>
                <p className="text-sm text-gray-500 mt-4 font-light">
                  Press Space to continue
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