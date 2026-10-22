import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '../ThemeProvider';
import { MarkdownBody } from './MarkdownBody';

const fence = '```';

function renderMarkdown(markdown) {
  const { container } = render(
    <ThemeProvider>
      <MemoryRouter>
        <MarkdownBody markdown={markdown} />
      </MemoryRouter>
    </ThemeProvider>,
  );
  return container;
}

describe('MarkdownBody', () => {
  it('drops every heading a level, so the page keeps the h1', () => {
    renderMarkdown('# One\n\n## Two\n\n### Three\n\n#### Four\n\n##### Five\n\n###### Six');

    expect(screen.getByRole('heading', { name: 'One' }).tagName).toBe('H2');
    expect(screen.getByRole('heading', { name: 'Two' }).tagName).toBe('H3');
    expect(screen.getByRole('heading', { name: 'Three' }).tagName).toBe('H4');
    expect(screen.getByRole('heading', { name: 'Four' }).tagName).toBe('H5');
    expect(screen.getByRole('heading', { name: 'Five' }).tagName).toBe('H6');
    expect(screen.getByRole('heading', { name: 'Six' }).tagName).toBe('H6');
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });

  it('renders emphasis, inline code and strikethrough', () => {
    const container = renderMarkdown('**bold** and *italic* and `code` and ~~struck~~');

    expect(container.querySelector('strong')).toHaveTextContent('bold');
    expect(container.querySelector('em')).toHaveTextContent('italic');
    expect(container.querySelector('code')).toHaveTextContent('code');
    expect(container.querySelector('del')).toHaveTextContent('struck');
  });

  it('turns a single Enter into a line break', () => {
    const container = renderMarkdown('Line one\nLine two');

    expect(container.querySelectorAll('p')).toHaveLength(1);
    expect(container.querySelector('p br')).toBeInTheDocument();
  });

  it('renders both kinds of list, a quote and a rule', () => {
    const container = renderMarkdown('- First\n- Second\n\n1. Step one\n2. Step two\n\n> Worth keeping.\n\n---');

    expect(container.querySelectorAll('ul li')).toHaveLength(2);
    expect(container.querySelectorAll('ol li')).toHaveLength(2);
    expect(container.querySelector('blockquote')).toHaveTextContent('Worth keeping.');
    expect(container.querySelector('hr')).toBeInTheDocument();
  });

  it('puts a table in a box of its own that scrolls sideways', () => {
    renderMarkdown('| Item | Slot |\n| --- | --- |\n| Ringblade | Weapon |');

    const table = screen.getByRole('table');
    expect(within(table).getByRole('cell', { name: 'Ringblade' })).toBeInTheDocument();
    expect(getComputedStyle(table.parentElement).overflowX).toBe('auto');
  });

  it('keeps a code block as written, in a box of its own that scrolls sideways', () => {
    const container = renderMarkdown(`${fence}\nline one\n  line two\n${fence}`);

    const block = container.querySelector('pre');
    expect(block.querySelector('code').textContent).toBe('line one\n  line two\n');
    expect(getComputedStyle(block).overflowX).toBe('auto');
  });

  it('shows an image from this site with its caption', () => {
    renderMarkdown('![The map](/images/map.webp)');

    expect(screen.getByRole('img', { name: 'The map' })).toHaveAttribute('src', '/images/map.webp');
    expect(screen.getByRole('figure')).toHaveTextContent('The map');
  });

  it('shows an image from another site without telling it which page it\'s on', () => {
    renderMarkdown('![Elsewhere](https://example.com/shot.png)');

    const image = screen.getByRole('img', { name: 'Elsewhere' });
    expect(image).toHaveAttribute('src', 'https://example.com/shot.png');
    expect(image).toHaveAttribute('referrerpolicy', 'no-referrer');
  });

  it('shows only the caption of an image that isn\'t a web address', () => {
    const container = renderMarkdown('![Mail](mailto:hi@example.com) ![Script](javascript:alert(1))');

    expect(container.querySelector('img')).not.toBeInTheDocument();
    expect(container).toHaveTextContent('Mail Script');
  });

  it('keeps a link on this site in the app', () => {
    renderMarkdown('[Ravah](/eternals/ravah)');

    const link = screen.getByRole('link', { name: 'Ravah' });
    expect(link).toHaveAttribute('href', '/eternals/ravah');
    expect(link).not.toHaveAttribute('target');
  });

  it('opens a link to another site in a new tab, without telling it where the reader came from', () => {
    renderMarkdown('[Arkheron](https://www.arkheron.com/)');

    const link = screen.getByRole('link', { name: 'Arkheron' });
    expect(link).toHaveAttribute('href', 'https://www.arkheron.com/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('keeps mailto and anchor links', () => {
    renderMarkdown('[Mail](mailto:hi@example.com) and [Jump](#items)');

    expect(screen.getByRole('link', { name: 'Mail' })).toHaveAttribute('href', 'mailto:hi@example.com');
    expect(screen.getByRole('link', { name: 'Jump' })).toHaveAttribute('href', '/#items');
  });

  it.each([
    ['a script link', '[Click](javascript:alert(1))'],
    ['a protocol-relative link', '[Click](//evil.example.com)'],
    ['a backslash link', '[Click](/\\evil.example.com)'],
  ])('shows %s as plain text', (label, markdown) => {
    const container = renderMarkdown(markdown);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(container).toHaveTextContent('Click');
  });

  it('never turns HTML into markup', () => {
    const container = renderMarkdown('<b>raw bold</b>\n\n<script>window.pwned = true;</script>\n\n<img src="x">');

    expect(container.querySelector('b')).not.toBeInTheDocument();
    expect(container.querySelector('script')).not.toBeInTheDocument();
    expect(container.querySelector('img')).not.toBeInTheDocument();
    expect(window.pwned).toBeUndefined();
  });

  it('renders nothing for an empty body', () => {
    const container = renderMarkdown('');

    expect(container).toHaveTextContent('');
  });
});
