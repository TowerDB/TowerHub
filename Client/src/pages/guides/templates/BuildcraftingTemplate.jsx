import { GuideSection } from './GuideSection';
import { GuideTemplate } from './GuideTemplate';

export const BuildcraftingTemplate = (
  <GuideTemplate>
    <GuideSection
      title="Full Eternal sets versus Shattered builds"
      hint="What each approach gives you, and when to choose it."
      required
    />
    <GuideSection
      title="Two-piece set bonuses"
      hint="How two-piece bonuses work, and how to plan around them."
      required
    />
    <GuideSection
      title="Mixing Relics from different sets"
      hint="How to combine sets, and what to look for when you do."
      required
    />
    <GuideSection
      title="Ability combinations and synergies"
      hint="Which abilities work well together, and why."
      required
    />
    <GuideSection
      title="Offensive, defensive, and utility-focused builds"
      hint="What each kind of build does, with an example of each."
      required
    />
    <GuideSection
      title="Adapting builds to your team and opponents"
      hint="How to change a build for who you play with and against."
      required
    />
  </GuideTemplate>
);
