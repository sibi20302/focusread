// Controls component - Minimal, zen-focused design
import React, { useEffect, useCallback, useState } from 'react';
import { useAppStore } from '../store';
import { SpeedController } from '../services/SpeedController';
import { ErrorHandler, safeSync } from '../utils/errorHandler';

interface ControlsProps {
  speedController: SpeedController;
  onNavigate?: (direction: 'forward' | 'backward', wordCount: number) => void;
}

const Controls: React.FC<ControlsProps> = ({ 
  speedController, 
  onNavigate 
}) => {
  const { 
    isPlaying, 
    currentSpeed, 
    processedText, 
    currentWordIndex,
    togglePlayback,
    setCurrentSpeed,
    getReadingProgress
  } = useAppStore();

  const [localSpeed, setLocalSpeed] = useState(currentSpeed);

  // Sync local speed with store
  useEffect(() => {
    setLocalSpeed(currentSpeed);
  }, [currentSpeed]);

  // Handle play/pause toggle
  const handlePlayPause = useCallback(() => {
    if (isPlaying) {
      speedController.pause();
    } else {
      speedController.play();
    }
    togglePlayback();
  }, [isPlaying, speedController, togglePlayback]);

  // Handle speed changes
  const handleSpeedChange = useCallback((newSpeed: number) => {
    const result = safeSync(
      () => {
        speedController.setSpeed(newSpeed);
        setCurrentSpeed(newSpeed);
        setLocalSpeed(newSpeed);
        return true;
      },
      () => ErrorHandler.createSpeedValidationError(newSpeed)
    );

    if (!result.success) {
      // Reset to previous valid value on error
      setLocalSpeed(currentSpeed);
    }
  }, [speedController, setCurrentSpeed, currentSpeed]);

  // Handle speed slider input (real-time preview)
  const handleSpeedInput = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newSpeed = parseInt(event.target.value, 10);
    setLocalSpeed(newSpeed);
  }, []);

  // Handle speed slider change (commit the change)
  const handleSpeedCommit = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newSpeed = parseInt(event.target.value, 10);
    handleSpeedChange(newSpeed);
  }, [handleSpeedChange]);

  // Handle rewind (5 words back)
  const handleRewind = useCallback(() => {
    if (processedText && onNavigate) {
      onNavigate('backward', 5);
    }
  }, [processedText, onNavigate]);

  // Handle skip (5 words forward)
  const handleSkip = useCallback(() => {
    if (processedText && onNavigate) {
      onNavigate('forward', 5);
    }
  }, [processedText, onNavigate]);

  // Calculate progress percentage
  const progressPercentage = Math.round(getReadingProgress());

  // Check if navigation is available
  const canRewind = processedText && currentWordIndex > 0;
  const canSkip = processedText && currentWordIndex < processedText.totalWords - 1;

  return (
    <div className="bg-black border-t border-gray-800 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Primary Controls - Centered and Compact */}
        <div className="flex items-center justify-center mb-4">
          <div className="flex items-center space-x-3">
            {/* Rewind Button */}
            <button
              onClick={handleRewind}
              disabled={!canRewind}
              className={`
                p-2 rounded-full transition-all duration-200
                ${canRewind 
                  ? 'bg-gray-800 hover:bg-gray-700 text-white border border-gray-600 hover:border-gray-500' 
                  : 'bg-gray-900 text-gray-600 cursor-not-allowed border border-gray-800'
                }
              `}
              title="Rewind 5 words (Left Arrow)"
              aria-label="Rewind 5 words"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M15.707 15.707a1 1 0 01-1.414 0l-5-5a1 1 0 010-1.414l5-5a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 010 1.414zm-6 0a1 1 0 01-1.414 0l-5-5a1 1 0 010-1.414l5-5a1 1 0 011.414 1.414L5.414 10l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
            </button>

            {/* Play/Pause Button - Primary Action */}
            <button
              onClick={handlePlayPause}
              className="px-6 py-3 bg-white text-black rounded-full font-medium hover:bg-gray-100 transition-all duration-200 flex items-center space-x-2 min-w-[100px] justify-center"
              title={isPlaying ? "Pause (Spacebar)" : "Play (Spacebar)"}
            >
              {isPlaying ? (
                <>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                  </svg>
                  <span>Play</span>
                </>
              )}
            </button>

            {/* Skip Button */}
            <button
              onClick={handleSkip}
              disabled={!canSkip}
              className={`
                p-2 rounded-full transition-all duration-200
                ${canSkip 
                  ? 'bg-gray-800 hover:bg-gray-700 text-white border border-gray-600 hover:border-gray-500' 
                  : 'bg-gray-900 text-gray-600 cursor-not-allowed border border-gray-800'
                }
              `}
              title="Skip 5 words (Right Arrow)"
              aria-label="Skip 5 words"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0l5 5a1 1 0 010 1.414l-5 5a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414zm6 0a1 1 0 011.414 0l5 5a1 1 0 010 1.414l-5 5a1 1 0 01-1.414-1.414L14.586 10l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>

        {/* Speed Control - Compact */}
        <div className="mb-4">
          <div className="flex items-center justify-center mb-2">
            <div className="text-center">
              <div className="text-lg font-light text-white">
                {localSpeed} WPM
              </div>
            </div>
          </div>
          
          <div className="max-w-xs mx-auto">
            <input
              type="range"
              aria-label="Reading speed in words per minute"
              min={150}
              max={800}
              step="25"
              value={localSpeed}
              onInput={handleSpeedInput}
              onChange={handleSpeedCommit}
              className="w-full h-1 bg-gray-800 rounded-lg appearance-none cursor-pointer speed-slider"
            />
            
            {/* Speed markers */}
            <div className="flex justify-between text-xs text-gray-400 mt-1 font-light">
              <span>150</span>
              <span>475</span>
              <span>800</span>
            </div>
          </div>
        </div>

        {/* Progress and Stats - Compact */}
        {processedText && (
          <div className="text-center">
            <div className="text-xs text-gray-500 font-light">
              {currentWordIndex + 1} of {processedText.totalWords} • {progressPercentage}% complete
            </div>
          </div>
        )}
      </div>

      {/* Custom slider styles */}
      <style>{`
        .speed-slider::-webkit-slider-thumb {
          appearance: none;
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #ffffff;
          cursor: pointer;
          border: 2px solid #000000;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        }

        .speed-slider::-moz-range-thumb {
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #ffffff;
          cursor: pointer;
          border: 2px solid #000000;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        }

        .speed-slider::-webkit-slider-thumb:hover {
          background: #f3f4f6;
          transform: scale(1.1);
        }

        .speed-slider::-moz-range-thumb:hover {
          background: #f3f4f6;
          transform: scale(1.1);
        }

        .speed-slider:focus {
          outline: none;
        }

        .speed-slider::-webkit-slider-track {
          background: #1f2937;
          height: 3px;
          border-radius: 2px;
        }

        .speed-slider::-moz-range-track {
          background: #1f2937;
          height: 3px;
          border-radius: 2px;
        }
      `}</style>
    </div>
  );
};

export default Controls;