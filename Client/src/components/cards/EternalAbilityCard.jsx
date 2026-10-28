import { AbilityDetails } from '../abilities/AbilityDetails';
import { Card } from './Card';
import { CardSection } from './CardSection';
import { getAbilityIcon } from '../../utilities/game/gameArt';

export function EternalAbilityCard({ ability, eternalSlug }) {
  const iconUrl = getAbilityIcon(eternalSlug);

  return (
    <Card id={`ability-${eternalSlug}`} iconUrl={iconUrl} subtitle="Eternal ability" Title={ability.name}>
      <CardSection>
        <AbilityDetails ability={ability} />
      </CardSection>
    </Card>
  );
}
