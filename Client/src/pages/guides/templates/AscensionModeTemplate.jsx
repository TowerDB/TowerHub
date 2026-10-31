import { GuideSection } from './GuideSection';
import { GuideTemplate } from './GuideTemplate';

export const AscensionModeTemplate = (
  <GuideTemplate>
    <GuideSection
      title="Match structure and objectives"
      hint="How an Ascension match runs, and what wins it."
      required
    />
    <GuideSection
      title="Floors, Beacons, and ascending the Tower"
      hint="How floors work, what Beacons do, and how a team moves up."
      required
    />
    <GuideSection
      title="Looting and preparing for fights"
      hint="What to gather on each floor before the fighting starts."
      required
    />
    <GuideSection
      title="PvP encounters and team eliminations"
      hint="How fights between teams go, and how a team is eliminated."
      required
    />
    <GuideSection
      title="Challenge Rifts"
      hint="What Challenge Rifts are, and when they are worth taking."
      required
    />
    <GuideSection
      title="Strategies for surviving each floor"
      hint="What a team should focus on, floor by floor."
      required
    />
    <GuideSection
      title="Preparing for the final showdown"
      hint="How to go into the last fight with the best chance of winning."
      required
    />
  </GuideTemplate>
);
