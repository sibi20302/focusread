// Demo script showing global keyboard shortcuts functionality
import { KeyboardHandler } from '../services/KeyboardHandler';

// Example usage of the KeyboardHandler service
export function demonstrateKeyboardShortcuts() {
  console.log('🎹 FocusRead Global Keyboard Shortcuts Demo');
  console.log('==========================================');

  // Create keyboard handler with callbacks
  const keyboardHandler = new KeyboardHandler({
    onPlayPause: () => {
      console.log('▶️/⏸️ Play/Pause toggled via spacebar');
    },
    onNavigateBackward: (wordCount) => {
      console.log(`⬅️ Navigated backward ${wordCount} words via left arrow`);
    },
    onNavigateForward: (wordCount) => {
      console.log(`➡️ Navigated forward ${wordCount} words via right arrow`);
    }
  });

  // Enable keyboard shortcuts
  keyboardHandler.enable();
  console.log('✅ Global keyboard shortcuts enabled');

  // Demonstrate functionality
  console.log('\n📋 Available shortcuts:');
  console.log('  • Spacebar: Play/Pause toggle');
  console.log('  • Left Arrow: Navigate backward 5 words');
  console.log('  • Right Arrow: Navigate forward 5 words');
  console.log('  • Ctrl/Cmd + Minus: Decrease speed (future feature)');
  console.log('  • Ctrl/Cmd + Plus: Increase speed (future feature)');

  console.log('\n🔧 Features:');
  console.log('  • Works throughout the application');
  console.log('  • Respects input field focus (won\'t interfere with typing)');
  console.log('  • Can be enabled/disabled programmatically');
  console.log('  • Integrates with Zustand store and services');

  // Simulate keyboard events (for demo purposes)
  console.log('\n🧪 Simulating keyboard events...');
  
  // Simulate spacebar
  const spaceEvent = new KeyboardEvent('keydown', { code: 'Space' });
  document.dispatchEvent(spaceEvent);
  
  // Simulate left arrow
  const leftEvent = new KeyboardEvent('keydown', { code: 'ArrowLeft' });
  document.dispatchEvent(leftEvent);
  
  // Simulate right arrow
  const rightEvent = new KeyboardEvent('keydown', { code: 'ArrowRight' });
  document.dispatchEvent(rightEvent);

  // Demonstrate disable/enable
  console.log('\n🔄 Testing enable/disable functionality...');
  keyboardHandler.disable();
  console.log('❌ Keyboard shortcuts disabled');
  
  // This event should not trigger callbacks
  document.dispatchEvent(spaceEvent);
  console.log('   (Spacebar pressed but no action - shortcuts disabled)');
  
  keyboardHandler.enable();
  console.log('✅ Keyboard shortcuts re-enabled');
  
  // This should work again
  document.dispatchEvent(spaceEvent);

  // Cleanup
  setTimeout(() => {
    keyboardHandler.destroy();
    console.log('\n🧹 Cleanup completed - keyboard handler destroyed');
  }, 1000);

  return keyboardHandler;
}

// Example of integration with React components
export function getKeyboardShortcutsConfig() {
  return {
    shortcuts: [
      {
        key: 'Space',
        description: 'Play/Pause toggle',
        requirement: '5.1'
      },
      {
        key: 'ArrowLeft',
        description: 'Navigate backward 5 words',
        requirement: '5.2'
      },
      {
        key: 'ArrowRight',
        description: 'Navigate forward 5 words',
        requirement: '5.3'
      }
    ],
    features: [
      'Global scope - works throughout application',
      'Input field awareness - won\'t interfere with typing',
      'Programmatic control - can be enabled/disabled',
      'Store integration - syncs with application state',
      'Service integration - works with SpeedController and SessionManager'
    ]
  };
}

// Export for use in other examples or tests
export { KeyboardHandler };