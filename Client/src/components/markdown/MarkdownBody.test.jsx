import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../providers/AppProvider';
import { ThemeProvider } from '../providers/ThemeProvider';
import { MarkdownBody } from './MarkdownBody';

const fence = '```';

const gameData = {
  eternals: [{
    slug: 'ravah',
    name: 'Ravah',
    ability: { name: 'Blood Surge', description: 'Strikes nearby foes.', mechanics: [], levels: [] },
  }],
  items: [{
    slug: 'wrath-cleaver',
    name: 'Wrath Cleaver',
    slot: 'Weapon',
    lore: 'Forged in anger.',
    eternalSlug: 'ravah',
    abilities: [],
  }],
};

const mechanic = { name: 'Airborne Attack', definition: 'Travels over obstacles.' };

const build = {
  slug: 'ravah-tank',
  name: 'Ravah Tank',
  author: 'Ravah',
  tags: ['Frontline'],
  setBonuses: [],
  loadout: Object.fromEntries(
    ['crown', 'amulet', 'firstWeapon', 'secondWeapon', 'anchor', 'consumable']
      .map((key) => [key, { slug: 'wrath-cleaver', name: 'Wrath Cleaver' }]),
  ),
};

function renderMarkdown(markdown) {
  vi.stubGlobal('fetch', vi.fn((url) => Promise.resolve(
    String(url).startsWith('/api/builds/ravah-tank')
      ? Response.json(build)
      : String(url).startsWith('/api/builds/')
        ? new Response(null, { status: 404 })
        : String(url).startsWith('/api/mechanics/')
          ? (url === '/api/mechanics/airborne-attack' ? Response.json(mechanic) : new Response(null, { status: 404 }))
          : Response.json(gameData),
  )));
  const { container } = render(
    <ThemeProvider>
      <AppProvider>
        <MemoryRouter>
          <MarkdownBody markdown={markdown} />
        </MemoryRouter>
      </AppProvider>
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
    expect(container.querySelector('img[alt=""]')).toBeInTheDocument();
  });

  it('renders <---> on its own line as a decorative divider, not as text', () => {
    const container = renderMarkdown('Above\n\n<--->\n\nBelow');

    expect(container.querySelector('img[alt=""]')).toBeInTheDocument();
    expect(container).not.toHaveTextContent('<--->');
  });

  it('leaves <---> inside a sentence as typed', () => {
    const container = renderMarkdown('Left <---> right');

    expect(container).toHaveTextContent('Left <---> right');
  });

  it('puts a table in a box of its own that scrolls sideways', () => {
    renderMarkdown('| Item | Slot |\n| --- | --- |\n| Ringblade | Weapon |');

    const table = screen.getByRole('table');
    expect(within(table).getByRole('cell', { name: 'Ringblade' })).toBeInTheDocument();
    expect(getComputedStyle(table.parentElement).overflowX).toBe('auto');
  });

  it('embeds a YouTube video from a yt block', () => {
    const container = renderMarkdown(`${fence}yt\nhttps://youtu.be/dQw4w9WgXcQ\n${fence}`);

    expect(container.querySelector('iframe').getAttribute('src'))
      .toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(container.querySelector('pre')).toBeNull();
  });

  it('keeps a yt block as code when it holds no YouTube address', () => {
    const container = renderMarkdown(`${fence}yt\nhttps://example.com/watch?v=dQw4w9WgXcQ\n${fence}`);

    expect(container.querySelector('iframe')).toBeNull();
    expect(container.querySelector('pre')).not.toBeNull();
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

  it.each([
    ['www.arkheron.com', 'https://www.arkheron.com/'],
    ['arkheron.com', 'https://arkheron.com/'],
  ])('opens a link to %s, written with no protocol, in a new tab', (address, href) => {
    renderMarkdown(`[Arkheron](${address})`);

    const link = screen.getByRole('link', { name: 'Arkheron' });
    expect(link).toHaveAttribute('href', href);
    expect(link).toHaveAttribute('target', '_blank');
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

  it('embeds an item as a link with its card in a tooltip', async () => {
    renderMarkdown('Take @item:wrath-cleaver first.');

    const link = await screen.findByRole('link', { name: 'Wrath Cleaver' });
    expect(link).toHaveAttribute('href', '/items/wrath-cleaver');

    fireEvent.mouseOver(link);
    expect(await screen.findByText('Forged in anger.')).toBeInTheDocument();
  });

  it('embeds a mechanic as a chip with its definition in a tooltip', async () => {
    const container = renderMarkdown('Use an @mechanic:airborne-attack here.');

    const chip = await screen.findByRole('button', { name: 'Airborne Attack' });
    expect(container.querySelector('p')).toContainElement(chip);

    fireEvent.mouseOver(chip);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Travels over obstacles.');
  });

  it('embeds an eternal\'s ability as a card', async () => {
    renderMarkdown('@ability:ravah');

    expect(await screen.findByRole('heading', { name: 'Blood Surge' })).toBeInTheDocument();
    expect(screen.getByText('Strikes nearby foes.')).toBeInTheDocument();
  });

  it.each([
    ['an unknown ability', '@ability:no-such-eternal'],
    ['an unknown item', '@item:no-such-item'],
    ['an unknown mechanic', '@mechanic:no-such-mechanic'],
    ['an unknown build', '@build:no-such-build'],
    ['an email address', 'hi@item:wrath-cleaver.com'],
    ['inline code', '`@item:wrath-cleaver`'],
    ['a slug with no kind', '@wrath-cleaver'],
  ])('leaves %s as typed', async (label, markdown) => {
    const container = renderMarkdown(markdown);

    await screen.findByText(/./);
    expect(screen.queryByRole('link', { name: 'Wrath Cleaver' })).not.toBeInTheDocument();
    expect(container).toHaveTextContent(markdown.replaceAll('`', ''));
  });

  it('embeds a build as its card', async () => {
    renderMarkdown('Try this:\n\n@build:ravah-tank');

    const link = await screen.findByRole('link', { name: /Ravah Tank/ });
    expect(link).toHaveAttribute('href', '/builds/ravah-tank');
  });

  it('renders nothing for an empty body', () => {
    const container = renderMarkdown('');

    expect(container).toHaveTextContent('');
  });
});
