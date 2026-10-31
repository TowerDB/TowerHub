import { GuideSection } from './GuideSection';
import { GuideTemplate } from './GuideTemplate';

export const SpiresModeTemplate = (
  <GuideTemplate>
    <GuideSection
      title="Floor progression and match structure"
      hint="How a Spires run is laid out, and how a team climbs."
      required
    />
    <GuideSection
      title="Preparing builds before each floor"
      hint="What to set up before a floor starts."
      required
    />
    <GuideSection
      title="Managing limited attempts"
      hint="How attempts work, and how to spend them."
      required
    />
    <GuideSection
      title="Economy"
      hint="How resources are earned, and what to spend them on."
      required
    />
    <GuideSection
      title="Team compositions and combat strategy"
      hint="Which teams work in 3v3, and how they should fight."
      required
    />
    <GuideSection
      title="Adapting builds between encounters"
      hint="What to change after a fight, and how to read what went wrong."
      required
    />
    <GuideSection
      title="Strategies for climbing higher"
      hint="What separates a deep run from a short one."
      required
    />
  </GuideTemplate>
);
