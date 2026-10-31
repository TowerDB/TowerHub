import { Children } from 'react';
import { splitSections } from '../../../utilities/content/guideSections';
import { AdvancedTipsTemplate } from './AdvancedTipsTemplate';
import { AscensionModeTemplate } from './AscensionModeTemplate';
import { BeginnersTemplate } from './BeginnersTemplate';
import { BuildcraftingTemplate } from './BuildcraftingTemplate';
import { CombatAndMechanicsTemplate } from './CombatAndMechanicsTemplate';
import { CommunityGeneralTemplate } from './CommunityGeneralTemplate';
import { CommunityEternalTemplate, EternalTemplate } from './EternalTemplate';
import { GameModesTemplate } from './GameModesTemplate';
import { MapsAndExplorationTemplate } from './MapsAndExplorationTemplate';
import { RelicsAndItemsTemplate } from './RelicsAndItemsTemplate';
import { SpiresModeTemplate } from './SpiresModeTemplate';
import { TeamStrategyTemplate } from './TeamStrategyTemplate';

export const guideCategories = [
  { value: 'General', label: 'General' },
  { value: 'Eternal', label: 'Eternal' },
  { value: 'Community', label: 'Community' },
];

export const guideTemplates = [
  {
    value: 'beginners',
    label: 'Beginner\'s Guide to Arkheron',
    description: 'An introduction to the game for new players.',
    category: 'General',
    Template: BeginnersTemplate,
  },
  {
    value: 'game-modes',
    label: 'Game Modes Guide',
    description: 'An overview of Arkheron\'s different game modes.',
    category: 'General',
    Template: GameModesTemplate,
  },
  {
    value: 'ascension-mode',
    label: 'Ascension Mode Guide',
    description: 'A complete guide to Arkheron\'s Ascension Mode.',
    category: 'General',
    Template: AscensionModeTemplate,
  },
  {
    value: 'spires-mode',
    label: 'Spires Mode Guide',
    description: 'A guide to the focused 3v3 arena mode.',
    category: 'General',
    Template: SpiresModeTemplate,
  },
  {
    value: 'relics-and-items',
    label: 'Relics & Item System Guide',
    description: 'An explanation of Arkheron\'s core item-based progression system.',
    category: 'General',
    Template: RelicsAndItemsTemplate,
  },
  {
    value: 'buildcrafting',
    label: 'Buildcrafting Guide',
    description: 'How to combine items to create effective builds.',
    category: 'General',
    Template: BuildcraftingTemplate,
  },
  {
    value: 'combat-and-mechanics',
    label: 'Combat & Mechanics Guide',
    description: 'A reference for understanding and improving at Arkheron\'s combat.',
    category: 'General',
    Template: CombatAndMechanicsTemplate,
  },
  {
    value: 'maps-and-exploration',
    label: 'Maps, Objectives & Exploration Guide',
    description: 'Everything players need to know about navigating the Tower and interacting with its environment.',
    category: 'General',
    Template: MapsAndExplorationTemplate,
  },
  {
    value: 'team-strategy',
    label: 'Team Strategy & Composition Guide',
    description: 'How to work with teammates and make better decisions as a squad.',
    category: 'General',
    Template: TeamStrategyTemplate,
  },
  {
    value: 'advanced-tips',
    label: 'Advanced Tips & Strategies',
    description: 'A collection of higher-level strategies for players who understand the fundamentals.',
    category: 'General',
    Template: AdvancedTipsTemplate,
  },
  {
    value: 'eternal',
    label: 'Eternal Guide',
    description: 'An official guide to one eternal.',
    category: 'Eternal',
    Template: EternalTemplate,
  },
  {
    value: 'community-eternal',
    label: 'Eternal',
    description: 'Your guide to one eternal.',
    category: 'Community',
    Template: CommunityEternalTemplate,
  },
  {
    value: 'community-general',
    label: 'General',
    description: 'Your guide to anything else, in your own format.',
    category: 'Community',
    Template: CommunityGeneralTemplate,
  },
];

export function getSectionTitles({ Template }) {
  return Children.toArray(Template.props.children)
    .map((section) => section.props.title)
    .filter(Boolean);
}

export function getSubcategories(category) {
  return guideTemplates.filter((template) => template.category === category);
}

// The template whose sections fit the body, of those for the guide's category. When none does the
// last is used, which is General for a community guide, whose one untitled section takes any body.
export function findGuideTemplate(guide) {
  const candidates = getSubcategories(guide.category);

  return candidates.find((template) => (
    splitSections(guide.body, getSectionTitles(template))
  )) ?? candidates.at(-1);
}
