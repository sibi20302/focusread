import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from './index';
import { TextProcessor } from '../services/TextProcessor';

const store = () => useAppStore.getState();
const load = (text: string) => store().setProcessedText(new TextProcessor().processText(text));

describe('reading flow', () => {
  beforeEach(() => {
    localStorage.clear();
    store().resetText();
    store().clearError();
  });

  it('shows the last word of a paragraph before the review opens', () => {
    load('One two three.\n\nFour five.');
    store().togglePlayback();
    store().advance();
    store().advance();
    expect(store().getCurrentWord()).toBe('three');
    expect(store().showParagraphSynthesis).toBe(false);

    store().advance();
    expect(store().showParagraphSynthesis).toBe(true);
    expect(store().isPlaying).toBe(false);
  });

  it('keeps reading from the next paragraph after Continue', () => {
    load('One.\n\nFour five.');
    store().togglePlayback();
    store().advance();
    store().resumeFromSynthesis();
    expect(store().getCurrentWord()).toBe('Four');
    expect(store().isPlaying).toBe(true);
  });

  it('stops at the end, and play starts again from the first word', () => {
    load('One two.');
    store().togglePlayback();
    store().advance();
    store().advance();
    store().togglePlayback();
    expect(store().isPlaying).toBe(false);
    expect(store().getCurrentWord()).toBe('two');

    store().togglePlayback();
    expect(store().isPlaying).toBe(true);
    expect(store().getCurrentWord()).toBe('One');
  });

  it('stops at either end when moving by words, without an error', () => {
    load('One two three.');
    store().navigateByWords(5);
    expect(store().getCurrentWord()).toBe('three');
    store().navigateByWords(-5);
    expect(store().getCurrentWord()).toBe('One');
    expect(store().currentError).toBeNull();
  });

  it('does nothing when play is pressed with no text', () => {
    store().togglePlayback();
    expect(store().isPlaying).toBe(false);
  });

  it('remembers the speed', () => {
    store().setCurrentSpeed(450);
    expect(JSON.parse(localStorage.getItem('focusread-settings')!).preferredWPM).toBe(450);
  });

  it('refuses a speed outside 150 to 800', () => {
    store().setCurrentSpeed(300);
    store().setCurrentSpeed(900);
    expect(store().currentSpeed).toBe(300);
    expect(store().currentError?.code).toBe('SPEED_VALIDATION_ERROR');
  });
});
