import { GuideSection } from './GuideSection';
import { GuideTemplate } from './GuideTemplate';

export const MapsAndExplorationTemplate = (
  <GuideTemplate>
    <GuideSection
      title="Map layouts and navigation"
      hint="How the maps are laid out, and how to get around them."
      required
    />
    <GuideSection
      title="Beacons and floor objectives"
      hint="What a floor asks of a team, and how Beacons fit in."
      required
    />
    <GuideSection
      title="Shrines, Challenge Rifts, Memory Rifts, Quest"
      hint="What each one offers, and which are worth the time."
      required
    />
    <GuideSection
      title="Chests and loot locations"
      hint="Where to find chests and loot."
      required
    />
    <GuideSection
      title="Monsters and PvE encounters"
      hint="What you'll fight, and what it's worth to fight it."
      required
    />
    <GuideSection
      title="Map awareness and efficient exploration"
      hint="How to read a map, and how to spend time on it well."
      required
    />
  </GuideTemplate>
);
