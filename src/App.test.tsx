// These drive the real app: real store, real text processing, nothing mocked.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { useAppStore } from './store';

const loadText = (text: string) => {
  fireEvent.change(screen.getByLabelText('Paste your text:'), { target: { value: text } });
  fireEvent.click(screen.getByText('Start Reading'));
  return screen.findByTestId('current-word');
};
const word = () => screen.getByTestId('current-word').textContent;
const press = (code: string) => fireEvent.keyDown(document.body, { code });

describe('FocusRead', () => {
  beforeEach(() => {
    localStorage.clear();
    act(() => {
      useAppStore.getState().resetText();
      useAppStore.getState().clearError();
    });
    render(<App />);
  });

  it('shows the first word with one red anchor letter', async () => {
    await loadText('Reading is easy.');
    expect(word()).toBe('Reading');
    expect(screen.getByTestId('anchor').textContent).toBe('a');
  });

  it('moves exactly 5 words with the arrow keys', async () => {
    await loadText('w1 w2 w3 w4 w5 w6 w7 w8 w9 w10 w11 w12');
    press('ArrowRight');
    expect(word()).toBe('w6');
    press('ArrowLeft');
    expect(word()).toBe('w1');
  });

  it('moves 5 words with the buttons', async () => {
    await loadText('w1 w2 w3 w4 w5 w6 w7 w8');
    fireEvent.click(screen.getByLabelText('Skip 5 words'));
    expect(word()).toBe('w6');
    fireEvent.click(screen.getByLabelText('Rewind 5 words'));
    expect(word()).toBe('w1');
  });

  it('plays and pauses with Space, once per press', async () => {
    await loadText('One two three four five six.');
    press('Space');
    expect(useAppStore.getState().isPlaying).toBe(true);
    press('Space');
    expect(useAppStore.getState().isPlaying).toBe(false);
  });

  it('pauses with a tap while reading', async () => {
    await loadText('One two three four five six.');
    fireEvent.click(screen.getByText('Play'));
    fireEvent.click(screen.getByTestId('current-word'));
    expect(useAppStore.getState().isPlaying).toBe(false);
  });

  it('leaves the keyboard alone while text is being typed', async () => {
    const box = screen.getByLabelText('Paste your text:');
    await userEvent.type(box, 'one two');
    expect(box).toHaveValue('one two');
  });

  it('opens the paragraph for review, then carries on', async () => {
    await loadText('One.\n\nTwo three.');
    act(() => useAppStore.getState().setCurrentSpeed(800));
    press('Space');
    expect(await screen.findByText('Paragraph Complete')).toBeInTheDocument();
    press('Space');
    expect(await screen.findByText('Finished')).toBeInTheDocument();
  });

  it('reads an uploaded markdown file', async () => {
    const file = new File(['# Título\n\nBody [link](https://example.com).'], 'notes.md', { type: 'text/markdown' });
    await userEvent.upload(screen.getByLabelText('Upload a file:'), file);
    await waitFor(() => expect(word()).toBe('Título'));
    expect(useAppStore.getState().processedText!.totalWords).toBe(3);
  });

  it('says so when a text has no words in it', async () => {
    fireEvent.change(screen.getByLabelText('Paste your text:'), { target: { value: '... !!!' } });
    fireEvent.click(screen.getByText('Start Reading'));
    expect(await screen.findByText('There are no words to read in that text.')).toBeInTheDocument();
  });

  it('goes back to the start screen with New Text', async () => {
    await loadText('One two.');
    fireEvent.click(screen.getByText('New Text'));
    expect(screen.getByText('Begin Reading')).toBeInTheDocument();
  });
});
