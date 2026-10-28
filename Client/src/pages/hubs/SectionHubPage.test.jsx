import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { SectionHubPage } from './SectionHubPage';

describe('SectionHubPage', () => {
  it('renders its header and children', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <SectionHubPage title="Explore" description="Look around.">
            <p>Hub content</p>
          </SectionHubPage>
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Explore' })).toBeInTheDocument();
    expect(screen.getByText('Look around.')).toBeInTheDocument();
    expect(screen.getByText('Hub content')).toBeInTheDocument();
  });
});
