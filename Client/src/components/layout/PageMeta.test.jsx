import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { PageMeta } from './PageMeta';

function renderMeta(path, props) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <PageMeta {...props} />
    </MemoryRouter>,
  );
}

function head(selector) {
  return document.head.querySelector(selector);
}

describe('PageMeta', () => {
  it('titles and describes the page in the document head', () => {
    renderMeta('/eternals', { title: 'Eternals', description: 'Every eternal.' });

    expect(document.title).toBe('Eternals — TowerHub');
    expect(head('meta[name="description"]')).toHaveAttribute('content', 'Every eternal.');
    expect(head('meta[name="robots"]')).toBeNull();
  });

  it('falls back to the site\'s title and description', () => {
    renderMeta('/', {});

    expect(document.title).toBe('TowerHub — The Arkheron Database');
    expect(head('meta[name="description"]').getAttribute('content')).toMatch(/^TowerHub is the Arkheron database/);
  });

  it('gives the page one canonical URL on towerhub.io, without a trailing slash or query string', () => {
    renderMeta('/eternals/ravah/?ref=discord', {});

    expect(head('link[rel="canonical"]')).toHaveAttribute('href', 'https://towerhub.io/eternals/ravah');
  });

  it('keeps the home page\'s canonical URL at the root', () => {
    renderMeta('/', {});

    expect(head('link[rel="canonical"]')).toHaveAttribute('href', 'https://towerhub.io/');
  });

  it('asks search engines not to index the page when told to', () => {
    renderMeta('/items', { title: 'Items', noIndex: true });

    expect(head('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });
});
