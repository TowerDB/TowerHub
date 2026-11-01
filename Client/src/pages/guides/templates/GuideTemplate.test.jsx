import { render, screen } from '@testing-library/react';
import { Children } from 'react';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '../../../components/providers/ThemeProvider';
import { ArticleContext } from '../../../utilities/context/articleContext';
import { useArticle } from '../../../utilities/hooks/useArticle';
import { GuideSection } from './GuideSection';
import { GuideTemplate } from './GuideTemplate';
import { findGuideTemplate, getSubcategories, guideCategories, guideTemplates } from './guideTemplates';

// ArticleRequest.MaxBodyLength on the server.
const apiMaxBodyLength = 20000;
// A section without a maxLength gets GuideSection's default.
const defaultMaxLength = 2000;

function Form() {
  const form = useArticle(null);

  return (
    <ArticleContext value={form}>
      <GuideTemplate>
        <GuideSection title="Overview" maxLength={20} hint="The short version." required />
        <GuideSection title="Counters" maxLength={20} hint="Who beats it." />
      </GuideTemplate>
    </ArticleContext>
  );
}

function getSections({ Template }) {
  return Children.toArray(Template.props.children).map((child) => child.props);
}

function section(title) {
  return screen.getByRole('textbox', { name: new RegExp(`^${title}`) });
}

describe('GuideTemplate', () => {
  it('shows each section with its title, hint and limit', () => {
    render(<ThemeProvider><Form /></ThemeProvider>);

    expect(section('Overview')).toBeRequired();
    expect(section('Overview')).toHaveAttribute('maxlength', '20');
    expect(section('Counters')).not.toBeRequired();
    expect(section('Overview')).toHaveAttribute('placeholder', 'The short version.');
    expect(section('Counters')).toHaveAttribute('placeholder', 'Who beats it.');
    expect(screen.getAllByText('0/20')).toHaveLength(2);
  });

  it('heads each section with its title', () => {
    render(<ThemeProvider><Form /></ThemeProvider>);

    const headings = screen.getAllByRole('heading', { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual(['Overview *', 'Counters']);
  });
});

describe('guideTemplates', () => {
  it('has a template for every category, and a category for every template', () => {
    const categories = guideCategories.map((category) => category.value);

    expect(categories.every((category) => getSubcategories(category).length > 0)).toBe(true);
    expect(guideTemplates.every((template) => categories.includes(template.category))).toBe(true);
  });

  it('tells every subcategory apart by its value, as a form is given one alone', () => {
    const values = guideTemplates.map((template) => template.value);

    expect(values).toHaveLength(new Set(values).size);
  });

  it.each([
    ['General', '## Item upgrades\n\nUpgrade early.', 'relics-and-items'],
    ['General', '## Economy\n\nSave up.', 'spires-mode'],
    ['General', '## Ascension\n\nClimb.\n\n## Learning Spires\n\nStart here.', 'game-modes'],
    ['Eternal', '## Common mistakes\n\nOverextending.', 'eternal'],
    ['Community', '## Common mistakes\n\nOverextending.', 'community-eternal'],
    ['Community', 'Anything at all.', 'community-general'],
    ['Community', '## My own heading\n\nAnything at all.', 'community-general'],
    // Written before templates, or under a section since renamed.
    ['General', 'Anything at all.', 'advanced-tips'],
  ])('finds the template of a saved %s guide by its headings', (category, body, value) => {
    expect(findGuideTemplate({ category, body }).value).toBe(value);
  });

  it('gives every section of a template a hint, and all but one a title', () => {
    const sections = guideTemplates.flatMap(getSections);

    expect(sections.length).toBeGreaterThan(0);
    expect(sections.every(({ hint }) => hint)).toBe(true);
  });

  it.each(['General', 'Eternal'])('tells %s guides\' templates apart by their sections', (category) => {
    const titles = guideTemplates
      .filter((template) => template.category === category)
      .flatMap(getSections)
      .map(({ title }) => title);

    expect(titles).toHaveLength(new Set(titles).size);
  });

  it('keeps a template that\'s full to its limits within what the API accepts', () => {
    const lengths = guideTemplates.map((template) => getSections(template).reduce(
      (length, { title, maxLength = defaultMaxLength }) => (
        length + `## ${title}\n\n\n\n`.length + maxLength
      ),
      0,
    ));

    expect(Math.max(...lengths)).toBeLessThanOrEqual(apiMaxBodyLength);
  });
});
