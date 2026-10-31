import { GuideSection } from './GuideSection';
import { GuideTemplate } from './GuideTemplate';

export const RelicsAndItemsTemplate = (
  <GuideTemplate>
    <GuideSection
      title="Weapons, Crowns, and Amulets"
      hint="What each slot does, and how they differ."
      required
    />
    <GuideSection
      title="Relic sets and set bonuses"
      hint="How sets work, and what their bonuses give."
      required
    />
    <GuideSection
      title="Item upgrades"
      hint="How items are upgraded, and what an upgrade changes."
      required
    />
    <GuideSection
      title="Finding Relics"
      hint="Where Relics come from, and how to look for the ones you need."
      required
    />
    <GuideSection
      title="Chest / Shops"
      hint="What chests and shops offer, and how to use them."
      required
    />
    <GuideSection
      title="Consumables / Anchors"
      hint="What consumables and Anchors do, and when to use them."
      required
    />
  </GuideTemplate>
);
