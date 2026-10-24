import { fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useScrollToTop } from './useScrollToTop';

function Page({ name }) {
  const navigate = useNavigate();
  useScrollToTop();

  return (
    <>
      <h1>{name}</h1>
      <Link to="/next">Next</Link>
      <Link to="?edit=true">Edit</Link>
      <button type="button" onClick={() => navigate(-1)}>Back</button>
    </>
  );
}

function renderPages() {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<Page name="First" />} />
        <Route path="next" element={<Page name="Next" />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('useScrollToTop', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('scrolls to the top when a link opens another page', () => {
    renderPages();

    fireEvent.click(screen.getByRole('link', { name: 'Next' }));

    expect(screen.getByRole('heading', { name: 'Next' })).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);
  });

  it('leaves the scroll alone on the first page and when only the query changes', () => {
    renderPages();

    fireEvent.click(screen.getByRole('link', { name: 'Edit' }));

    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('leaves going back to the browser', () => {
    renderPages();

    fireEvent.click(screen.getByRole('link', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(screen.getByRole('heading', { name: 'First' })).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledOnce();
  });
});
