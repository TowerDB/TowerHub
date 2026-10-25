import { Box, Typography } from '@mui/material';
import { EternalLink } from '../../components/links/EternalLink';
import { SetBonus } from '../../components/eternals/SetBonus';

// The set bonus of each eternal with at least two of the build's items, as it was in the build's
// patch. Left out when the build has none.
export function BuildSetBonuses({ setBonuses }) {
  const styles = getStyles();

  return setBonuses.length > 0
    ? (
        <Box component="section" aria-labelledby="set-bonuses-heading">
          <Typography variant="h2" id="set-bonuses-heading" sx={styles.heading}>
            Set bonuses
          </Typography>
          <Box component="ul" sx={styles.list}>
            {
              setBonuses.map((bonus) => (
                <SetBonus
                  key={bonus.eternalSlug}
                  component="li"
                  eternalSlug={bonus.eternalSlug}
                  name={bonus.name}
                  description={bonus.description}
                  after={(
                    <>
                      <Box component="span" aria-hidden="true"> - </Box>
                      <EternalLink slug={bonus.eternalSlug} name={bonus.eternalName} underline="always" />
                    </>
                  )}
                />
              ))
            }
          </Box>
        </Box>
      )
    : null;
}

function getStyles() {
  return {
    heading: {
      mb: { xs: 2, md: 3 },
    },
    list: {
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
  };
}
