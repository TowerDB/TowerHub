import { GuideSection } from './GuideSection';
import { GuideTemplate } from './GuideTemplate';

export const GameModesTemplate = (
  <GuideTemplate>
    <GuideSection
      title="Ascension"
      hint="What Ascension is and who it suits."
      required
    />
    <GuideSection
      title="Spires and Endless Spires"
      hint="How the two Spires modes work, and how they differ."
      required
    />
    <GuideSection
      title="Learning Spires"
      hint="What Learning Spires teaches, and who should start there."
      required
    />
    <GuideSection
      title="Training Mode and Sparring"
      hint="What each is for, and how to get the most from practice."
      required
    />
    <GuideSection
      title="Bot Games and Custom Games"
      hint="When to play each, and how to set one up."
      required
    />
    <GuideSection
      title="Key differences between each mode"
      hint="How the modes compare, and how to choose between them."
      required
    />
  </GuideTemplate>
);
