import { describe, expect, it } from 'vitest';
import { getRichMarkdownError, stripMarkdown } from './markdown';

// The API's RichMarkdownTests holds the same cases, as the two must agree.
describe('finding rich Markdown', () => {
  it.each([
    ['Stay near the shards.'],
    ['[Ravah](/eternals/ravah)'],
    ['[Jump](#items)'],
    ['[Ravah][ravah]\n\n[ravah]: /eternals/ravah'],
    ['**Stay** hidden.\n\n| Item | Slot |\n| --- | --- |\n| Ringblade | Weapon |'],
    ['Up 5 & down 6, or Q&A'],
    ['Awww. So close.'],
    ['Ask @Ravah about it'],
    ['[Ravah](eternals/ravah)'],
    ['[Tip]: Stay back. Then run.'],
    ['Stay.behind the wall, e.g. here'],
  ])('finds nothing in %j', (markdown) => {
    expect(getRichMarkdownError(markdown)).toBe('');
  });

  it.each([
    ['[x](https://example.com)'],
    ['[x](http://example.com)'],
    ['[x](HTTPS://example.com)'],
    ['[x](https:example.com)'],
    ['[x](https:/example.com)'],
    ['[x](mailto:hi@example.com)'],
    ['[x](<https://example.com>)'],
    ['[x](\nhttps://example.com\n)'],
    ['[x][y]\n\n[y]: https://example.com'],
    ['[y]\n\n> [y]: https://example.com'],
    ['<https://example.com>'],
    ['<hi@example.com>'],
    ['See https://example.com now'],
    ['See www.example.com now'],
    ['See WWW.example.com now'],
    ['See _www.example.com_ now'],
    ['Mail hi@example.com now'],
    ['[x](example.com)'],
    ['[x](EXAMPLE.COM)'],
    ['[x](example.com/news)'],
    ['[x](<example.com>)'],
    ['[x](\nexample.com\n)'],
    ['> [x](\n> example.com)'],
    ['[x][y]\n\n[y]: example.com'],
    ['[y]\n\n> [y]:\n> example.com'],
  ])('finds the link off this site in %j', (markdown) => {
    expect(getRichMarkdownError(markdown)).not.toBe('');
  });

  it.each([
    ['http\\://example.com'],
    ['www\\.example.com'],
    ['hi\\@example.com'],
    ['[x](https\\://example.com)'],
    ['\\@item:ringblade'],
    ['http&#58;//example.com'],
    ['http&#x3a;//example.com'],
    ['http&colon;//example.com'],
    ['www&period;example.com'],
    ['hi&commat;example.com'],
    ['[x](h&#116;tps://example.com)'],
    ['[x](example\\.com)'],
    ['[x](example&#46;com)'],
    ['&#64;item:ringblade'],
  ])('sees through the escape or character reference in %j', (markdown) => {
    expect(getRichMarkdownError(markdown)).not.toBe('');
  });

  it.each([
    ['![Shot](https://example.com/shot.png)'],
    ['![The map](/images/map.webp)'],
    ['![Map][map]\n\n[map]: /images/map.webp'],
    ['[![Map](/images/map.webp)](/eternals)'],
  ])('finds the image in %j, even one on this site', (markdown) => {
    expect(getRichMarkdownError(markdown)).not.toBe('');
  });

  it.each([
    ['Use @item:ringblade first.'],
    ['Try @build:ravah-tank'],
    ['**@item:ringblade**'],
    ['## @item:ringblade'],
    ['| Item |\n| --- |\n| @item:ringblade |'],
  ])('finds the embed in %j', (markdown) => {
    expect(getRichMarkdownError(markdown)).not.toBe('');
  });

  it('finds too much rather than too little, so code counts', () => {
    expect(getRichMarkdownError('`https://example.com`')).not.toBe('');
  });

  it('lists each word once, in the order written', () => {
    const markdown = 'Use @item:ringblade then @build:ravah-tank and @item:ringblade, not [this](/eternals)';

    expect(getRichMarkdownError(markdown))
      .toMatch(/Remove: @item:ringblade, @build:ravah-tank, @item:ringblade,$/);
  });

  it('finds nothing in nothing', () => {
    expect(getRichMarkdownError('')).toBe('');
    expect(getRichMarkdownError(null)).toBe('');
  });
});

describe('getRichMarkdownError', () => {
  it('says what to remove', () => {
    expect(getRichMarkdownError('See www.example.com now')).toMatch(/Remove: www\.example\.com$/);
  });

  it('has nothing to say about Markdown that stays on this site', () => {
    expect(getRichMarkdownError('[Ravah](/eternals/ravah)')).toBe('');
  });
});

describe('stripMarkdown', () => {
  it.each([
    ['emphasis', '**Stay** _hidden_', 'Stay hidden'],
    ['a heading', '## The plan', 'The plan'],
    ['a bulleted list', '- Strike\n- Run', 'Strike Run'],
    ['a numbered list', '1. Strike\n2. Run', 'Strike Run'],
    ['a quote', '> Stay low', 'Stay low'],
    ['a rule', 'Strike\n\n---\n\nRun', 'Strike Run'],
    ['a table', '| Slot | Item |\n| --- | --- |\n| Crown | Vanish |', 'Slot Item Crown Vanish'],
    ['code', 'Press `Q`', 'Press Q'],
    ['struck-out text', 'Run ~~away~~', 'Run away'],
    ['a link', 'Use [smoke](/items/smoke)', 'Use smoke'],
    ['an image', '![Rotation](https://example.com/shot.png)', 'Rotation'],
    ['an embed', 'Use @item:ringblade with @build:shadow-hunter', 'Use ringblade with shadow-hunter'],
  ])('reduces %s to its text', (label, markdown, text) => {
    expect(stripMarkdown(markdown)).toBe(text);
  });

  it('keeps a lone ~, which players use for "about"', () => {
    expect(stripMarkdown('Stay over ~50% health')).toBe('Stay over ~50% health');
  });
});
