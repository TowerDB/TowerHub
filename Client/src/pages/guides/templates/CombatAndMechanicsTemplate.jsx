import { GuideSection } from './GuideSection';
import { GuideTemplate } from './GuideTemplate';

export const CombatAndMechanicsTemplate = (
  <GuideTemplate>
    <GuideSection
      title="Aiming and camera control"
      hint="How to aim well, and how to set up the camera for it."
      required
    />
    <GuideSection
      title="Movement, dodging, and positioning"
      hint="How to move in a fight, and where to stand."
      required
    />
    <GuideSection
      title="Abilities, cooldowns, and combos"
      hint="How to time abilities, and how to chain them together."
      required
    />
    <GuideSection
      title="Health and Fortitude"
      hint="What Health and Fortitude are, and how they differ."
      required
    />
    <GuideSection
      title="Damage, healing, and survivability"
      hint="How damage and healing work, and how to stay alive."
      required
    />
    <GuideSection
      title="Executions and revives"
      hint="How executions and revives work, and when to go for one."
      required
    />
    <GuideSection
      title="Combat fundamentals and common mistakes"
      hint="The habits that win fights, and the ones that lose them."
      required
    />
  </GuideTemplate>
);
