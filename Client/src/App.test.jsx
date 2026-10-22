import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

describe('App', () => {
  // The header asks who's signed in, so every request answers as if no one is.
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(null, { status: 401 }))));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.pushState({}, '', '/');
  });

  it('renders the header, main content area and footer around the home page', () => {
    render(<App />);

    expect(screen.getByRole('banner')).toHaveTextContent('TowerHub');
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Not affiliated with Bonfire Studios or Arkheron');
  });

  it('links to the eternals page from the main navigation', () => {
    render(<App />);

    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Eternals' })).toHaveAttribute('href', '/eternals');
  });

  it('shows the privacy policy at /privacy', () => {
    window.history.pushState({}, '', '/privacy');
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeInTheDocument();
  });

  it('shows a not found page that search engines won\'t index for an address no route matches', () => {
    window.history.pushState({}, '', '/no-such-page');
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Lost in the tower' })).toBeInTheDocument();
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });
});
