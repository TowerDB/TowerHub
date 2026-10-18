import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App', () => {
  it('renders the header, main content area and footer around the home page', () => {
    render(<App />);

    expect(screen.getByRole('banner')).toHaveTextContent('TOWER');
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Not affiliated with Bonfire Studios or Arkheron');
  });
});
