import { markdownHint } from '../../../utilities/content/articles';
import { GuideSection } from './GuideSection';
import { GuideTemplate } from './GuideTemplate';

// One field in the author's own format, with no title or heading.
export const CommunityGeneralTemplate = (
  <GuideTemplate>
    <GuideSection maxLength={3000} hint={markdownHint} required />
  </GuideTemplate>
);
