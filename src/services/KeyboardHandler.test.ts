// KeyboardHandler service tests
import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from 'vitest';
import { KeyboardHandler } from './KeyboardHandler';

describe('KeyboardHandler', () => {
  let keyboardHandler: KeyboardHandler;
  let mockCallbacks: {
    onPlayPause: Mock<() => void>;
    onNavigateBackward: Mock<(count: number) => void>;
    onNavigateForward: Mock<(count: number) => void>;
  };

  beforeEach(() => {
    mockCallbacks = {
      onPlayPause: vi.fn(),
      onNavigateBackward: vi.fn(),
      onNavigateForward: vi.fn(),
    };

    keyboardHandler = new KeyboardHandler(mockCallbacks);
  });

  afterEach(() => {
    keyboardHandler.destroy();
    vi.clearAllMocks();
  });

  describe('initialization', () => {
    it('should create a KeyboardHandler instance', () => {
      expect(keyboardHandler).toBeInstanceOf(KeyboardHandler);
    });

    it('should start disabled by default', () => {
      expect(keyboardHandler.isKeyboardHandlerEnabled()).toBe(false);
    });
  });

  describe('enable/disable functionality', () => {
    it('should enable keyboard event listening', () => {
      keyboardHandler.enable();
      expect(keyboardHandler.isKeyboardHandlerEnabled()).toBe(true);
    });

    it('should disable keyboard event listening', () => {
      keyboardHandler.enable();
      keyboardHandler.disable();
      expect(keyboardHandler.isKeyboardHandlerEnabled()).toBe(false);
    });

    it('should not enable twice', () => {
      keyboardHandler.enable();
      keyboardHandler.enable();
      expect(keyboardHandler.isKeyboardHandlerEnabled()).toBe(true);
    });
  });

  describe('keyboard event handling', () => {
    beforeEach(() => {
      keyboardHandler.enable();
    });

    it('should handle spacebar for play/pause', () => {
      const event = new KeyboardEvent('keydown', { code: 'Space' });
      document.dispatchEvent(event);
      
      expect(mockCallbacks.onPlayPause).toHaveBeenCalledTimes(1);
    });

    it('should handle left arrow for backward navigation', () => {
      const event = new KeyboardEvent('keydown', { code: 'ArrowLeft' });
      document.dispatchEvent(event);
      
      expect(mockCallbacks.onNavigateBackward).toHaveBeenCalledWith(5);
    });

    it('should handle right arrow for forward navigation', () => {
      const event = new KeyboardEvent('keydown', { code: 'ArrowRight' });
      document.dispatchEvent(event);
      
      expect(mockCallbacks.onNavigateForward).toHaveBeenCalledWith(5);
    });

    it('should not handle events when disabled', () => {
      keyboardHandler.disable();
      
      const event = new KeyboardEvent('keydown', { code: 'Space' });
      document.dispatchEvent(event);
      
      expect(mockCallbacks.onPlayPause).not.toHaveBeenCalled();
    });
  });

  describe('input element detection', () => {
    it('should not handle events when focus is on input elements', () => {
      // Create a mock input element
      const input = document.createElement('input');
      document.body.appendChild(input);
      input.focus();

      const event = new KeyboardEvent('keydown', { 
        code: 'Space',
        target: input
      } as KeyboardEventInit);
      
      // Manually call the private method through event dispatch
      document.dispatchEvent(event);
      
      expect(mockCallbacks.onPlayPause).not.toHaveBeenCalled();
      
      // Cleanup
      document.body.removeChild(input);
    });

    it('should not handle events when focus is on textarea elements', () => {
      const textarea = document.createElement('textarea');
      document.body.appendChild(textarea);
      textarea.focus();

      const event = new KeyboardEvent('keydown', { 
        code: 'Space',
        target: textarea
      } as KeyboardEventInit);
      
      document.dispatchEvent(event);
      
      expect(mockCallbacks.onPlayPause).not.toHaveBeenCalled();
      
      // Cleanup
      document.body.removeChild(textarea);
    });
  });

  describe('configuration updates', () => {
    it('should update configuration callbacks', () => {
      const newCallback = vi.fn();
      
      keyboardHandler.updateConfig({
        onPlayPause: newCallback
      });
      
      keyboardHandler.enable();
      
      const event = new KeyboardEvent('keydown', { code: 'Space' });
      document.dispatchEvent(event);
      
      expect(newCallback).toHaveBeenCalledTimes(1);
      expect(mockCallbacks.onPlayPause).not.toHaveBeenCalled();
    });
  });

  describe('cleanup', () => {
    it('should properly cleanup event listeners on destroy', () => {
      keyboardHandler.enable();
      expect(keyboardHandler.isKeyboardHandlerEnabled()).toBe(true);
      
      keyboardHandler.destroy();
      expect(keyboardHandler.isKeyboardHandlerEnabled()).toBe(false);
    });
  });
});