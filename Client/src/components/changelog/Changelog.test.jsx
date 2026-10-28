import { fireEvent, render, screen, waitForElementToBeRemoved, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Changelog } from './Changelog';
import { ThemeProvider } from '../providers/ThemeProvider';
import { formatDay } from '../../utilities/content/date';

// Ravah's history, as the API derives it from the seed.
const patches = [
  patch('0.21.0f', '2026-07-29', [
    subject('Eternal', 'ravah', 'Ravah', [change('IsActive', [value('true', 'false')])]),
  ]),
  patch('0.21.0', '2026-07-14', [
    subject('Item', 'ringblade', 'Ringblade', [
      change('Damage', [value('24', '26')], { ability: 'Take Flight' }),
    ]),
    subject('Item', 'shadowsmoke-crown', 'Shadowsmoke Crown', [
      change('UpgradeEffect', [{
        level: 3,
        before: null,
        after: null,
        runs: [{ text: 'Invisible for 1.5 seconds when leaving smoke.', kind: 'Added' }],
      }], { kind: 'Added' }),
    ]),
  ]),
  patch('0.20.0', '2026-06-10', [
    subject('Eternal', 'ravah', 'Ravah', [
      change('SetBonusDescription', [{
        level: null,
        before: null,
        after: null,
        runs: [
          { text: 'Ranged damage increased by ', kind: null },
          { text: '20%', kind: 'Removed' },
          { text: ' ', kind: null },
          { text: '25%', kind: 'Added' },
        ],
      }]),
    ]),
  ]),
  patch('0.19h', '2026-04-16', [
    subject('Ability', 'ravah', 'The Parliament', [
      change('Stat', [value('20', '22')], { name: 'Cooldown', unit: 'Seconds' }),
    ]),
    subject('Item', 'boom-chakas', 'Boom Chakas', [change('IsActive', [value('true', 'false')])]),
  ]),
  patch('0.16c', '2026-02-26', [
    subject('Item', 'talonflight-crossbow', 'Talonflight Crossbow', [
      change('Mechanic', [value(null, '3')], { kind: 'Added', name: 'Pass Through' }),
      change('Mechanic', [value('1', null)], { kind: 'Removed', name: 'Exhaust' }),
      change('Mechanic', [value('3', '1')], { name: 'Stun' }),
      change('Stat', [value(null, '1', 1), value(null, '1', 2), value('2', '1', 3)], {
        name: 'Stun Duration',
        unit: 'Seconds',
      }),
    ], true),
  ]),
];

function patch(version, releasedOn, subjects) {
  return { version, releasedOn, subjects };
}

function subject(kind, slug, name, changes, isNew = false) {
  return { kind, slug, name, isNew, changes };
}

function change(property, values, extras = {}) {
  return { property, kind: 'Changed', ability: null, name: null, unit: null, values, ...extras };
}

function value(before, after, level = null) {
  return { level, before, after, runs: null };
}

function renderChangelog(load) {
  render(
    <MemoryRouter>
      <ThemeProvider>
        <Changelog load={load} />
      </ThemeProvider>
    </MemoryRouter>,
  );
}

async function renderLoaded(loaded) {
  renderChangelog(() => Promise.resolve(loaded));
  await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'));
}

describe('Changelog', () => {
  it('lists each patch newest first, with the day it was released', async () => {
    await renderLoaded(patches);

    const changelog = screen.getByRole('region', { name: 'Changelog' });
    expect(within(changelog).getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent))
      .toEqual(['0.21.0f', '0.21.0', '0.20.0', '0.19h', '0.16c']);
    expect(screen.getByText(formatDay('2026-07-29'))).toHaveAttribute('datetime', '2026-07-29');
  });

  it('links an item to its page', async () => {
    await renderLoaded(patches);

    expect(screen.getByRole('link', { name: 'Ringblade' })).toHaveAttribute('href', '/items/ringblade');
    expect(screen.queryByRole('link', { name: 'Ravah' })).not.toBeInTheDocument();
  });

  it('heads each subject with its kind and name', async () => {
    await renderLoaded(patches);

    expect(screen.getByRole('heading', { level: 4, name: 'The Parliament' }).previousSibling)
      .toHaveTextContent('Eternal ability');
    expect(screen.getByRole('heading', { level: 4, name: 'Talonflight Crossbow' }).previousSibling)
      .toHaveTextContent('Item - New');
  });

  it('shows a stat before and after, with its unit', async () => {
    await renderLoaded(patches);

    const line = screen.getByText('Cooldown').closest('li');
    expect(line).toHaveTextContent('20s→22s');
  });

  it('marks each level of a stat that changed differently at each level', async () => {
    await renderLoaded(patches);

    const line = screen.getByText('Stun Duration').closest('li');
    expect(line).toHaveTextContent('I—→1sII—→1sIII2s→1s');
  });

  it('names the ability that changed on an item with two', async () => {
    await renderLoaded(patches);

    expect(screen.getByText('Take Flight').closest('li')).toHaveTextContent('Take FlightDamage24→26');
  });

  it('marks the words a set bonus lost and gained', async () => {
    await renderLoaded(patches);

    expect(screen.getByText('Set bonus').closest('li'))
      .toHaveTextContent('Ranged damage increased by 20% 25%');
    expect(screen.getByText('20%').tagName).toBe('DEL');
    expect(screen.getByText('25%').tagName).toBe('INS');
  });

  it('shows a wholly new upgrade plainly, beside its level', async () => {
    await renderLoaded(patches);

    const line = screen.getByText('Upgrade').closest('li');
    expect(line).toHaveTextContent('UpgradeIIIInvisible for 1.5 seconds when leaving smoke.');
    expect(line.querySelector('ins')).toBeNull();
  });

  it('says in words that rotation or availability changed', async () => {
    await renderLoaded(patches);

    expect(screen.getByText('Left rotation')).toBeInTheDocument();
    expect(screen.getByText('Removed from the game')).toBeInTheDocument();
  });

  it('shows the level that unlocks a mechanic', async () => {
    await renderLoaded(patches);

    expect(screen.getByText('Pass Through').closest('li')).toHaveTextContent('Added, unlocks at III');
    expect(screen.getByText('Exhaust').closest('li')).toHaveTextContent('Removed');
    expect(screen.getByText('Stun').closest('li')).toHaveTextContent('Unlocks at I, was III');
  });

  it('shows five patches at a time, loading the next five until none are left', async () => {
    const active = (index) => patch(`1.${index}`, '2026-03-01', [
      subject('Eternal', 'ravah', 'Ravah', [change('IsActive', [value('true', 'false')])]),
    ]);
    // The empty patch is left out, so 12 are listed in all.
    const many = [...Array.from({ length: 12 }, (_, index) => active(index)), patch('1.99', '2026-03-02', [])];
    await renderLoaded(many);

    const changelog = screen.getByRole('region', { name: 'Changelog' });
    const count = () => within(changelog).getAllByRole('heading', { level: 3 }).length;
    expect(count()).toBe(5);

    fireEvent.click(screen.getByRole('button', { name: 'Load More' }));
    expect(count()).toBe(10);

    fireEvent.click(screen.getByRole('button', { name: 'Load More' }));
    expect(count()).toBe(12);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows a placeholder while it loads', () => {
    renderChangelog(() => new Promise(() => {}));

    expect(screen.getByRole('progressbar', { name: 'Loading changelog' })).toBeInTheDocument();
  });

  it('says so when nothing has changed', async () => {
    await renderLoaded([patch('1.99', '2026-03-02', [])]);

    const changelog = screen.getByRole('region', { name: 'Changelog' });
    expect(within(changelog).getByText('No changes have been recorded.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });
});
