import { AbilityDetails } from '../abilities/AbilityDetails';
import { Card } from './Card';
import { CardSection } from './CardSection';

// Kept as files rather than inlined, so every page's bundle doesn't carry all of them.
const icons = import.meta.glob('../../assets/eternals/*/ability.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});

export function EternalAbilityCard({ ability, eternalSlug }) {
  const iconUrl = icons[`../../assets/eternals/${eternalSlug}/ability.webp`];

  return (
    <Card id={`ability-${eternalSlug}`} iconUrl={iconUrl} subtitle="Eternal ability" title={ability.name}>
      <CardSection>
        <AbilityDetails ability={ability} />
      </CardSection>
    </Card>
  );
}
