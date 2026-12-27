/**
 * Controls Integration Example
 * 
 * Shows how the Controls component integrates with the main application
 * and other components like WordDisplay for a complete reading experience.
 * 
 * This example demonstrates:
 * - Service initialization and dependency injection
 * - Navigation callback implementation
 * - State synchronization between components
 * - Complete reading workflow
 */

import React, { useState, useCallback, useEffect } from 'react';
import Controls from '../components/Controls';
import WordDisplay from '../components/WordDisplay';
import { SpeedController } from '../services/SpeedController';
import { SessionManager } from '../services/SessionManager';
import { useAppStore } from '../store';

const ControlsIntegrationExample: React.FC = () => {
  // Initialize services (in real app, these might be provided via context or DI)
  const [speedController] = useState(() => new SpeedController());
  const [sessionManager] = useState(() => new SessionManager());

  // Get store state and actions
  const { 
    processedText, 
    currentWordIndex, 
    isPlaying,
    setCurrentSpeed,
    navigateToWord 
  } = useAppStore();

  // Handle navigation from Controls component
  const handleNavigate = useCallback((direction: 'forward' | 'backward', wordCount: number) => {
    if (!processedText) return;

    let newIndex: number;
    if (direction === 'forward') {
      newIndex = Math.min(currentWordIndex + wordCount, processedText.totalWords - 1);
    } else {
      newIndex = Math.max(currentWordIndex - wordCount, 0);
    }

    // Update the store with new position
    navigateToWord(newIndex);
    
    // Save progress to session
    sessionManager.saveProgress(newIndex);
    
    console.log(`Navigation: ${direction} ${wordCount} words, now at word ${newIndex + 1}`);
  }, [processedText, currentWordIndex, navigateToWord, sessionManager]);

  // Set up speed controller callbacks for immediate responsiveness
  useEffect(() => {
    speedController.onSpeedChange((newSpeed) => {
      setCurrentSpeed(newSpeed);
      console.log(`Speed changed to ${newSpeed} WPM`);
    });

    speedController.onPlayStateChange((playing) => {
      console.log(`Playback state: ${playing ? 'playing' : 'paused'}`);
    });
  }, [speedController, setCurrentSpeed]);

  // Load saved settings on mount
  useEffect(() => {
    const savedSettings = sessionManager.loadSettings();
    if (savedSettings.preferredWPM !== speedController.getCurrentSpeed()) {
      speedController.setSpeed(savedSettings.preferredWPM);
      setCurrentSpeed(savedSettings.preferredWPM);
    }
  }, [speedController, sessionManager, setCurrentSpeed]);

  return (
    <div className="controls-integration-example min-h-screen bg-black text-white">
      <div className="container mx-auto">
        {/* Header */}
        <div className="text-center py-6">
          <h1 className="text-3xl font-bold mb-2">Controls Integration Example</h1>
          <p className="text-gray-400">
            Demonstrates Controls component with WordDisplay and services
          </p>
        </div>

        {/* Main reading interface */}
        <div className="flex flex-col h-screen">
          {/* Word display area */}
          <div className="flex-1">
            <WordDisplay />
          </div>

          {/* Controls at bottom */}
          <div className="flex-shrink-0">
            <Controls
              speedController={speedController}
              sessionManager={sessionManager}
              onNavigate={handleNavigate}
            />
          </div>
        </div>

        {/* Debug info (for development) */}
        {typeof window !== 'undefined' && (
          <div className="fixed top-4 right-4 bg-gray-800 p-4 rounded-lg text-xs max-w-xs">
            <h3 className="font-bold mb-2">Debug Info</h3>
            <div>Speed: {speedController.getCurrentSpeed()} WPM</div>
            <div>Playing: {isPlaying ? 'Yes' : 'No'}</div>
            <div>Word: {currentWordIndex + 1} / {processedText?.totalWords || 0}</div>
            <div>Progress: {processedText ? Math.round(((currentWordIndex + 1) / processedText.totalWords) * 100) : 0}%</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ControlsIntegrationExample;