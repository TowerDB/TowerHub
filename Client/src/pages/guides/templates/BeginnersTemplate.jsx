import { GuideSection } from './GuideSection';
import { GuideTemplate } from './GuideTemplate';

export const BeginnersTemplate = (
  <GuideTemplate>
    <GuideSection
      title="Core gameplay and match objectives"
      hint="What a match looks like from start to finish, and what a team is trying to do."
      required
    />
    <GuideSection
      title="Basic controls and combat"
      hint="The controls a new player needs, and how a fight plays out."
      required
    />
    <GuideSection
      title="Understanding Echoes and Eternals"
      hint="What Echoes and Eternals are, and how they fit together."
      required
    />
    <GuideSection
      title="How Relics and abilities work"
      hint="What Relics are, what abilities do, and how to use them."
      required
    />
    <GuideSection
      title="Basic looting and item management"
      hint="What to pick up, what to leave, and how to manage what you carry."
      required
    />
    <GuideSection
      title="Essential tips for new players"
      hint="The few things worth knowing before a first match."
      required
    />
  </GuideTemplate>
);
