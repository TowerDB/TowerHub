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
        title="Strengths and weaknesses"
        hint="Where this Eternal shines, and where they struggle."
        required={required}
      />
      <GuideSection
        title="Best situations and game modes"
        hint="When to pick this Eternal, and which modes suit them."
        required={required}
      />
      <GuideSection
        title="Combat tips and ability combos"
        hint="How to fight with this Eternal, and which combos to learn."
        required={required}
      />
      <GuideSection
        title="Team synergies & counters"
        hint="Who works well alongside this Eternal, and who beats them."
        required={required}
      />
      <GuideSection
        title="Common mistakes"
        hint="What players often get wrong with this Eternal."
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
