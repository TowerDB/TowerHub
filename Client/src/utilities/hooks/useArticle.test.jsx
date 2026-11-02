import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, useImperativeHandle } from 'react';
import { describe, expect, it } from 'vitest';
import { ArticleContext } from '../context/articleContext';
import { useArticle } from './useArticle';
import { useArticleSection } from './useArticleSection';

const titles = ['Overview', 'Counters'];
const upperCased = [(text) => text.toUpperCase(), (text) => `${text}!`];
const noSwearing = [(text) => (text.includes('darn') ? 'Mind your language.' : '')];

function Form({ ref, guide = null, isRestricted, children }) {
  const form = useArticle(guide, { sectionTitles: titles, isRestricted });
  useImperativeHandle(ref, () => form);

  return <ArticleContext value={form}>{children}</ArticleContext>;
}

function Input({ name, ...rules }) {
  const { field } = useArticleSection(name, rules);
  const { helperText, error, required, inputRef, ...props } = field;

  return (
    <label>
      {name}
      <input {...props} ref={inputRef} aria-invalid={error} aria-required={required} />
      <span>{helperText}</span>
    </label>
  );
}

function Section(props) {
  return <Input isBody heading={props.name} {...props} />;
}

function renderForm(children, guide, isRestricted) {
  const ref = createRef();
  const form = (content) => (
    <Form ref={ref} guide={guide} isRestricted={isRestricted}>{content}</Form>
  );
  const { rerender } = render(form(children));

  return { ref, rerender: (next) => rerender(form(next)) };
}

function fill(name, value) {
  fireEvent.change(screen.getByRole('textbox', { name: new RegExp(`^${name}`) }), { target: { value } });
}

function save(ref, mode) {
  let isValid;
  act(() => {
    isValid = ref.current.validate(mode);
  });

  return isValid;
}

describe('useArticle', () => {
  it('reads a saved guide into its inputs', () => {
    const guide = { title: 'Ravah 101', summary: 'A start.', body: '## Counters\n\nStay back.' };
    const { ref } = renderForm(
      <>
        <Input name="title" />
        <Section name="Overview" />
        <Section name="Counters" />
      </>,
      guide,
    );

    expect(screen.getByRole('textbox', { name: /^title/ })).toHaveValue('Ravah 101');
    expect(screen.getByRole('textbox', { name: /^Counters/ })).toHaveValue('Stay back.');
    expect(ref.current.body).toBe('## Counters\n\nStay back.');
    expect(ref.current.isChanged).toBe(false);
  });

  it('keeps a saved section the template no longer has, in the one before it', () => {
    const guide = {
      title: 'Ravah 101',
      summary: 'A start.',
      body: '## Overview\n\nPlay safe.\n\n## Opening\n\nFarm.',
    };
    const { ref } = renderForm(
      <>
        <Section name="Overview" />
        <Section name="Counters" />
      </>,
      guide,
    );

    expect(ref.current.body).toBe(guide.body);
    expect(ref.current.isChanged).toBe(false);
  });

  it('joins the body sections in order, and leaves the other inputs out of it', () => {
    const { ref } = renderForm(
      <>
        <Input name="title" />
        <Section name="Overview" />
        <Section name="Counters" />
      </>,
    );

    fill('Counters', 'Stay back.');
    fill('Overview', 'Play safe.');
    fill('title', 'Ravah 101');

    expect(ref.current.contents).toEqual({
      title: 'Ravah 101',
      summary: undefined,
      body: '## Overview\n\nPlay safe.\n\n## Counters\n\nStay back.',
    });
  });

  it('trims what it saves, but leaves the input as typed', () => {
    const { ref } = renderForm(<Section name="Overview" />);

    fill('Overview', '  Play ');

    expect(screen.getByRole('textbox', { name: /^Overview/ })).toHaveValue('  Play ');
    expect(ref.current.body).toBe('## Overview\n\nPlay');
  });

  it('runs an input\'s own sanitizers in order, in place of the trim', () => {
    const { ref } = renderForm(<Section name="Overview" sanitizers={upperCased} />);

    fill('Overview', ' play ');

    expect(ref.current.body).toBe('## Overview\n\n PLAY !');
  });

  it('checks the sanitized text, so spaces alone count as missing', () => {
    const { ref } = renderForm(<Input name="title" />);

    fill('title', '   ');

    expect(save(ref, 'draft')).toBe(false);
  });

  it('shows a broken rule as it\'s broken, and refuses both kinds of save', () => {
    const { ref } = renderForm(<Section name="Overview" validators={noSwearing} />);

    fill('Overview', 'Oh darn.');

    expect(screen.getByText('Mind your language.')).toBeInTheDocument();
    expect(save(ref, 'draft')).toBe(false);
    expect(save(ref, 'publish')).toBe(false);
  });

  describe('when restricted', () => {
    it('refuses rich Markdown in any body section, and says what to remove', () => {
      const { ref } = renderForm(
        <>
          <Section name="Overview" />
          <Section name="Counters" />
        </>,
        undefined,
        true,
      );

      fill('Overview', 'Play safe.');
      fill('Counters', 'See www.example.com');

      expect(screen.getByRole('textbox', { name: /^Overview/ })).toHaveAttribute('aria-invalid', 'false');
      expect(screen.getByRole('textbox', { name: /^Counters/ })).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText(/Remove: www\.example\.com/)).toBeInTheDocument();
      expect(save(ref, 'draft')).toBe(false);
      expect(save(ref, 'publish')).toBe(false);
      expect(screen.getByRole('textbox', { name: /^Counters/ })).toHaveFocus();
    });

    it('shows what a saved guide already holds, before anything is changed', () => {
      renderForm(<Section name="Overview" />, { body: '## Overview\n\n![Shot](/shot.png)' }, true);

      expect(screen.getByRole('textbox', { name: /^Overview/ })).toHaveAttribute('aria-invalid', 'true');
    });

    it('leaves the inputs around the body alone', () => {
      const { ref } = renderForm(
        <>
          <Input name="title" />
          <Section name="Overview" />
        </>,
        undefined,
        true,
      );

      fill('title', 'See www.example.com');
      fill('Overview', 'Play safe.');

      expect(save(ref, 'publish')).toBe(true);
    });

    it('takes an input\'s own rule first', () => {
      renderForm(<Section name="Overview" validators={noSwearing} />, undefined, true);

      fill('Overview', 'Oh darn, www.example.com');

      expect(screen.getByText('Mind your language.')).toBeInTheDocument();
      expect(screen.queryByText(/Remove:/)).not.toBeInTheDocument();
    });
  });

  it('allows rich Markdown unless restricted', () => {
    const { ref } = renderForm(<Section name="Overview" />);

    fill('Overview', '![Shot](/shot.png)');

    expect(save(ref, 'publish')).toBe(true);
  });

  it('says nothing is missing until a save is refused, then until it\'s written', () => {
    const { ref } = renderForm(<Section name="Overview" required hint="The short version." />);
    const input = screen.getByRole('textbox', { name: /^Overview/ });

    expect(input).toHaveAttribute('placeholder', 'The short version.');
    expect(screen.queryByText('This is required.')).not.toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'false');

    save(ref, 'publish');
    expect(screen.getByText('This is required.')).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'true');

    fill('Overview', 'Play safe.');
    expect(screen.queryByText('This is required.')).not.toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'false');
  });

  it('needs `required` only to publish, and the title for a draft too', () => {
    const { ref } = renderForm(
      <>
        <Input name="title" />
        <Input name="summary" required />
        <Section name="Overview" />
      </>,
    );
    fill('Overview', 'Play safe.');

    expect(save(ref, 'draft')).toBe(false);

    fill('title', 'Ravah 101');
    expect(save(ref, 'draft')).toBe(true);
    expect(save(ref, 'publish')).toBe(false);

    fill('summary', 'A start.');
    expect(save(ref, 'publish')).toBe(true);
  });

  it('needs a body of some kind for a draft, and marks the first section', () => {
    const { ref } = renderForm(
      <>
        <Section name="Overview" />
        <Section name="Counters" />
      </>,
    );

    expect(save(ref, 'draft')).toBe(false);
    expect(screen.getByRole('textbox', { name: /^Overview/ })).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('textbox', { name: /^Counters/ })).toHaveAttribute('aria-invalid', 'false');

    fill('Counters', 'Stay back.');
    expect(save(ref, 'draft')).toBe(true);
  });

  it('counts an input only while it\'s mounted, and keeps its text for when it\'s back', () => {
    const first = <Section name="Overview" required />;
    const second = <Section name="Counters" />;
    const { ref, rerender } = renderForm(first);
    fill('Overview', 'Play safe.');

    rerender(second);
    fill('Counters', 'Stay back.');
    expect(ref.current.body).toBe('## Counters\n\nStay back.');

    rerender(first);
    expect(screen.getByRole('textbox', { name: /^Overview/ })).toHaveValue('Play safe.');
    expect(ref.current.body).toBe('## Overview\n\nPlay safe.');
  });

  it('clears the body, leaving the header', () => {
    const { ref } = renderForm(
      <>
        <Input name="title" />
        <Section name="Overview" />
        <Section name="Counters" />
      </>,
    );
    fill('title', 'Ravah 101');
    fill('Overview', 'Play safe.');
    fill('Counters', 'Stay back.');

    act(() => ref.current.clearBody());

    expect(ref.current.body).toBe('');
    expect(screen.getByRole('textbox', { name: /^Overview/ })).toHaveValue('');
    expect(screen.getByRole('textbox', { name: /^title/ })).toHaveValue('Ravah 101');
  });

  it('forgets a refused save when the body is cleared', () => {
    const { ref } = renderForm(<Section name="Overview" required />);
    save(ref, 'publish');
    expect(screen.getByText('This is required.')).toBeInTheDocument();

    act(() => ref.current.clearBody());

    expect(screen.queryByText('This is required.')).not.toBeInTheDocument();
  });

  it('has content once anything but a choice is written', () => {
    const { ref } = renderForm(
      <>
        <Input name="subcategory" />
        <Input name="title" />
      </>,
    );
    expect(ref.current.hasContent).toBe(false);

    fill('subcategory', 'community-general');
    fill('title', '   ');
    expect(ref.current.hasContent).toBe(false);

    fill('title', 'Ravah 101');
    expect(ref.current.hasContent).toBe(true);
  });

  it('says it\'s changed from what was saved, ignoring what trimming would undo', () => {
    const guide = { title: 'Ravah 101', summary: 'A start.', body: '## Overview\n\nPlay safe.' };
    const { ref } = renderForm(<Section name="Overview" />, guide);

    fill('Overview', ' Play safe. ');
    expect(ref.current.isChanged).toBe(false);

    fill('Overview', 'Play.');
    expect(ref.current.isChanged).toBe(true);
  });

  it('isn\'t changed by a choice, only by what\'s written', () => {
    const { ref } = renderForm(<Input name="subcategory" />);

    fill('subcategory', 'community-general');

    expect(ref.current.isChanged).toBe(false);
  });

  it('embeds an item at the end of the first section until one has been focused', () => {
    const { ref } = renderForm(
      <>
        <Section name="Overview" />
        <Section name="Counters" />
      </>,
    );
    fill('Overview', 'Use');

    act(() => ref.current.insertEmbed('item', 'ringblade'));

    expect(screen.getByRole('textbox', { name: /^Overview/ })).toHaveValue('Use @item:ringblade');
  });

  it('embeds an item in the section last focused, even after leaving for another input', () => {
    const { ref } = renderForm(
      <>
        <Input name="title" />
        <Section name="Overview" />
        <Section name="Counters" />
      </>,
    );

    fireEvent.focus(screen.getByRole('textbox', { name: /^Counters/ }));
    fireEvent.focus(screen.getByRole('textbox', { name: /^title/ }));
    act(() => ref.current.insertEmbed('item', 'ringblade'));

    expect(screen.getByRole('textbox', { name: /^Counters/ })).toHaveValue('@item:ringblade');
    expect(screen.getByRole('textbox', { name: /^title/ })).toHaveValue('');
  });

  it('leaves a section as it is when the link would not fit its limit', () => {
    const { ref } = renderForm(<Section name="Overview" maxLength={10} />);
    fill('Overview', 'Use it');

    act(() => ref.current.insertEmbed('item', 'ringblade'));

    expect(screen.getByRole('textbox', { name: /^Overview/ })).toHaveValue('Use it');
  });
});
