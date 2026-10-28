import { Typography } from '@mui/material';
import { getUpgrades } from '../../utilities/game/abilityLevels';
import { AbilitySection } from '../abilities/AbilitySection';
import { CardSection } from '../cards/CardSection';
import { ItemUpgrades } from './ItemUpgrades';

export function ItemAbilities({ item }) {
  const upgrades = getUpgrades(item.abilities);

  return (
    <>
      {
        item.abilities.map((ability) => (
          <CardSection key={ability.name}>
            <AbilitySection ability={ability} />
          </CardSection>
        ))
      }
      {
        upgrades.length > 0 && (
          <CardSection>
            <Typography variant="overline" component="h4">Upgrades</Typography>
            <ItemUpgrades abilities={item.abilities} />
          </CardSection>
        )
      }
    </>
  );
}
