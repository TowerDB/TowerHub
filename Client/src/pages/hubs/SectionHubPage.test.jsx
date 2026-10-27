import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { SectionHubPage } from './SectionHubPage';

describe('SectionHubPage', () => {
  it('renders the not found page when no section matches the route', () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/tools/missing']}>
          <SectionHubPage />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Lost in the tower' })).toBeInTheDocument();
  });
});
