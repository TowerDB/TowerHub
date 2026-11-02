import { GuideSection } from './GuideSection';
import { GuideTemplate } from './GuideTemplate';

// Every section is needed for an official Eternal guide, and a community one needs just one.
function createEternalTemplate(required) {
  return (
    <GuideTemplate>
      <GuideSection
        title="Overview and playstyle"
        hint="Who this Eternal is, what they do well, and how they play."
        required={required}
      />
      <GuideSection
        title="Individual weapon, crown, amulet abilities, and unique ability"
        hint="What each ability does, and how to use it."
        required={required}
      />
      <GuideSection
        title="Two-item set bonuses"
        hint="What the bonuses give, and which ones to aim for."
        required={required}
      />
      <GuideSection
        title="Rotation"
        hint="When to time your cooldowns for maximum impact."
        required={required}
      />
      <GuideSection
        title="Strengths and weaknesses"
        hint="Where this Eternal shines, and where they struggle."
        required={required}
      />
      <GuideSection
        title="Team synergies & counters"
        hint="Who works well alongside this Eternal, and who beats them."
        required={required}
      />
      <GuideSection
        title="Common mistakes"
        hint="What players get wrong, and how to avoid it."
        required={required}
      />
      <GuideSection
        title="Frequently asked questions"
        hint="What players ask most about this Eternal."
        required={required}
      />
    </GuideTemplate>
  );
}

export const EternalTemplate = createEternalTemplate(true);
export const CommunityEternalTemplate = createEternalTemplate(false);
