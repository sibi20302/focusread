import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SpeedController } from './SpeedController';

describe('SpeedController', () => {
  let speedController: SpeedController;

  beforeEach(() => {
    speedController = new SpeedController();
  });

  describe('initialization', () => {
    it('should initialize with default 300 WPM', () => {
      expect(speedController.getCurrentSpeed()).toBe(300);
      expect(speedController.getDefaultWPM()).toBe(300);
    });

    it('should initialize in paused state', () => {
      expect(speedController.isPlaying()).toBe(false);
    });

    it('should have correct WPM limits', () => {
      expect(speedController.getMinWPM()).toBe(150);
      expect(speedController.getMaxWPM()).toBe(800);
    });
  });

  describe('default speed initialization - Requirement 3.1', () => {
    it('should start with 300 WPM default when application starts', () => {
      // Test that a fresh SpeedController instance starts with 300 WPM
      // This validates Requirement 3.1: "WHEN the application starts, THE Speed_Controller SHALL default to 300 WPM"
      const freshController = new SpeedController();
      
      expect(freshController.getCurrentSpeed()).toBe(300);
      expect(freshController.getDefaultWPM()).toBe(300);
      
      // Verify the default is consistent across multiple instances
      const anotherController = new SpeedController();
      expect(anotherController.getCurrentSpeed()).toBe(300);
    });

    it('should maintain 300 WPM as the default value for reset operations', () => {
      // Test that the default value is consistently 300 WPM
      const controller = new SpeedController();
      
      // Change speed and then reset to verify default is preserved
      controller.setSpeed(500);
      expect(controller.getCurrentSpeed()).toBe(500);
      
      controller.resetToDefault();
      expect(controller.getCurrentSpeed()).toBe(300);
      
      // Verify getDefaultWPM always returns 300
      expect(controller.getDefaultWPM()).toBe(300);
    });
  });

  describe('speed validation', () => {
    it('should accept valid WPM values within range', () => {
      expect(() => speedController.setSpeed(150)).not.toThrow();
      expect(() => speedController.setSpeed(300)).not.toThrow();
      expect(() => speedController.setSpeed(800)).not.toThrow();
      expect(() => speedController.setSpeed(500)).not.toThrow();
    });

    it('should reject WPM values below minimum', () => {
      expect(() => speedController.setSpeed(149)).toThrow('Invalid WPM: 149. Must be between 150 and 800');
      expect(() => speedController.setSpeed(100)).toThrow();
      expect(() => speedController.setSpeed(0)).toThrow();
    });

    it('should reject WPM values above maximum', () => {
      expect(() => speedController.setSpeed(801)).toThrow('Invalid WPM: 801. Must be between 150 and 800');
      expect(() => speedController.setSpeed(1000)).toThrow();
    });

    it('should reject non-integer WPM values', () => {
      expect(() => speedController.setSpeed(300.5)).toThrow();
      expect(() => speedController.setSpeed(299.9)).toThrow();
    });

    it('should reject invalid WPM values', () => {
      expect(() => speedController.setSpeed(NaN)).toThrow();
      expect(() => speedController.setSpeed(Infinity)).toThrow();
      expect(() => speedController.setSpeed(-Infinity)).toThrow();
    });
  });

  describe('speed setting and retrieval', () => {
    it('should set and get speed correctly', () => {
      speedController.setSpeed(250);
      expect(speedController.getCurrentSpeed()).toBe(250);

      speedController.setSpeed(600);
      expect(speedController.getCurrentSpeed()).toBe(600);
    });

    it('should reset to default speed', () => {
      speedController.setSpeed(500);
      speedController.resetToDefault();
      expect(speedController.getCurrentSpeed()).toBe(300);
    });
  });

  describe('timing interval calculations', () => {
    it('should calculate correct intervals for various WPM values', () => {
      // 300 WPM = 60000ms / 300 = 200ms per word
      speedController.setSpeed(300);
      expect(speedController.getInterval()).toBe(200);

      // 150 WPM = 60000ms / 150 = 400ms per word
      speedController.setSpeed(150);
      expect(speedController.getInterval()).toBe(400);

      // 600 WPM = 60000ms / 600 = 100ms per word
      speedController.setSpeed(600);
      expect(speedController.getInterval()).toBe(100);

      // 800 WPM = 60000ms / 800 = 75ms per word
      speedController.setSpeed(800);
      expect(speedController.getInterval()).toBe(75);
    });

    it('should round intervals to nearest integer', () => {
      // 333 WPM = 60000ms / 333 = 180.18... ms -> 180ms
      speedController.setSpeed(333);
      expect(speedController.getInterval()).toBe(180);

      // 777 WPM = 60000ms / 777 = 77.22... ms -> 77ms
      speedController.setSpeed(777);
      expect(speedController.getInterval()).toBe(77);
    });
  });

  describe('playback state management', () => {
    it('should start playback with play()', () => {
      expect(speedController.isPlaying()).toBe(false);
      speedController.play();
      expect(speedController.isPlaying()).toBe(true);
    });

    it('should stop playback with pause()', () => {
      speedController.play();
      expect(speedController.isPlaying()).toBe(true);
      speedController.pause();
      expect(speedController.isPlaying()).toBe(false);
    });

    it('should toggle playback state', () => {
      expect(speedController.isPlaying()).toBe(false);
      speedController.toggle();
      expect(speedController.isPlaying()).toBe(true);
      speedController.toggle();
      expect(speedController.isPlaying()).toBe(false);
    });

    it('should not change state when calling play() while already playing', () => {
      speedController.play();
      expect(speedController.isPlaying()).toBe(true);
      speedController.play();
      expect(speedController.isPlaying()).toBe(true);
    });

    it('should not change state when calling pause() while already paused', () => {
      expect(speedController.isPlaying()).toBe(false);
      speedController.pause();
      expect(speedController.isPlaying()).toBe(false);
    });
  });

  describe('callback functionality', () => {
    it('should call speed change callback when speed changes', () => {
      const callback = vi.fn();
      speedController.onSpeedChange(callback);

      speedController.setSpeed(400);
      expect(callback).toHaveBeenCalledWith(400);

      speedController.setSpeed(500);
      expect(callback).toHaveBeenCalledWith(500);
      expect(callback).toHaveBeenCalledTimes(2);
    });

    it('should not call speed change callback when setting same speed', () => {
      const callback = vi.fn();
      speedController.onSpeedChange(callback);

      speedController.setSpeed(300); // Same as default
      expect(callback).not.toHaveBeenCalled();

      speedController.setSpeed(400);
      speedController.setSpeed(400); // Same as current
      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should call play state change callback on play/pause', () => {
      const callback = vi.fn();
      speedController.onPlayStateChange(callback);

      speedController.play();
      expect(callback).toHaveBeenCalledWith(true);

      speedController.pause();
      expect(callback).toHaveBeenCalledWith(false);

      expect(callback).toHaveBeenCalledTimes(2);
    });

    it('should not call play state callback when state does not change', () => {
      const callback = vi.fn();
      speedController.onPlayStateChange(callback);

      speedController.play();
      speedController.play(); // Already playing
      expect(callback).toHaveBeenCalledTimes(1);

      speedController.pause();
      speedController.pause(); // Already paused
      expect(callback).toHaveBeenCalledTimes(2);
    });
  });

  describe('configuration access', () => {
    it('should return configuration object', () => {
      const config = speedController.getConfig();
      expect(config).toEqual({
        currentWPM: 300,
        minWPM: 150,
        maxWPM: 800,
        defaultWPM: 300,
      });
    });

    it('should return a copy of configuration (not reference)', () => {
      const config = speedController.getConfig();
      config.currentWPM = 999; // Modify the returned object
      expect(speedController.getCurrentSpeed()).toBe(300); // Original should be unchanged
    });
  });

  describe('edge cases and boundary conditions', () => {
    it('should handle minimum WPM boundary', () => {
      speedController.setSpeed(150);
      expect(speedController.getCurrentSpeed()).toBe(150);
      expect(speedController.getInterval()).toBe(400);
    });

    it('should handle maximum WPM boundary', () => {
      speedController.setSpeed(800);
      expect(speedController.getCurrentSpeed()).toBe(800);
      expect(speedController.getInterval()).toBe(75);
    });

    it('should maintain state consistency across operations', () => {
      speedController.setSpeed(500);
      speedController.play();
      
      expect(speedController.getCurrentSpeed()).toBe(500);
      expect(speedController.isPlaying()).toBe(true);
      expect(speedController.getInterval()).toBe(120);

      speedController.setSpeed(250);
      expect(speedController.getCurrentSpeed()).toBe(250);
      expect(speedController.isPlaying()).toBe(true); // Should remain playing
      expect(speedController.getInterval()).toBe(240);
    });
  });

  describe('immediate speed change responsiveness', () => {
    it('should provide immediate speed changes during playback', () => {
      const speedCallback = vi.fn();
      speedController.onSpeedChange(speedCallback);
      
      speedController.play();
      speedController.setSpeed(400);
      
      // Speed change should be immediate
      expect(speedController.getCurrentSpeed()).toBe(400);
      expect(speedController.getInterval()).toBe(150);
      expect(speedCallback).toHaveBeenCalledWith(400);
      expect(speedController.isPlaying()).toBe(true); // Should remain playing
    });

    it('should handle rapid speed changes', () => {
      const speedCallback = vi.fn();
      speedController.onSpeedChange(speedCallback);
      
      speedController.setSpeed(200);
      speedController.setSpeed(400);
      speedController.setSpeed(600);
      
      expect(speedController.getCurrentSpeed()).toBe(600);
      expect(speedCallback).toHaveBeenCalledTimes(3);
      expect(speedCallback).toHaveBeenNthCalledWith(1, 200);
      expect(speedCallback).toHaveBeenNthCalledWith(2, 400);
      expect(speedCallback).toHaveBeenNthCalledWith(3, 600);
    });
  });
});