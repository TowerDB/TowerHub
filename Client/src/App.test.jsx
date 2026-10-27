import { render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { routes } from './routes';

function renderApp(path = '/') {
  render(<App router={createMemoryRouter(routes, { initialEntries: [path] })} />);
}

describe('App', () => {
  // The header asks who's signed in, so every request answers as if no one is.
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(null, { status: 401 }))));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the header, main content area and footer around the home page', () => {
    renderApp();

    expect(screen.getByRole('banner')).toHaveTextContent('TowerHub');
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Not affiliated with Bonfire Studios or Arkheron');
  });

  it('links to the eternals page from the footer navigation', () => {
    renderApp();

    const nav = within(screen.getByRole('contentinfo')).getByRole('navigation');
    expect(within(nav).getByRole('link', { name: 'Eternals' })).toHaveAttribute('href', '/eternals');
  });

  it('has a privacy policy page at /privacy', async () => {
    renderApp('/privacy');

    await waitFor(() => expect(document.title).toBe('Privacy Policy — TowerHub'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeInTheDocument();
  });

  it('renders the public Tools hub and its planned destination', async () => {
    renderApp('/tools');

    expect(await screen.findByRole('heading', { level: 1, name: 'Tools' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Build Tool Planned/ })).toHaveAttribute('href', '/tools/build-tool');
  });

  it('marks coming-soon destinations as noindex and links back to their section', async () => {
    renderApp('/tools/build-tool');

    expect(await screen.findByRole('heading', { level: 1, name: 'Build Tool' })).toBeInTheDocument();
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    expect(screen.getByRole('link', { name: 'Back to Tools' })).toHaveAttribute('href', '/tools');
  });

  it('routes featured builds to the planned page instead of a build detail', async () => {
    renderApp('/builds/featured');

    expect(await screen.findByRole('heading', { level: 1, name: 'Featured Builds' })).toBeInTheDocument();
  });

  it('shows a not found page that search engines won\'t index for an address no route matches', async () => {
    renderApp('/no-such-page');

    expect(await screen.findByRole('heading', { level: 1, name: 'Lost in the tower' })).toBeInTheDocument();
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });
});
