import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders FocusRead title', () => {
    render(<App />);
    expect(screen.getByText('FocusRead')).toBeDefined();
  });

  it('shows project setup complete message', () => {
    render(<App />);
    expect(screen.getByText('Project setup complete')).toBeDefined();
  });
});