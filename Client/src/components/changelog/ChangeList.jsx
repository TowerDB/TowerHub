import { Box, Typography } from '@mui/material';
import { ChangeLine } from './ChangeLine';
import { groupByAbility } from '../../utilities/game/changes';
import { useTheme } from '../../utilities/hooks/useTheme';

// A subject's changes, with an ability's under its name. isCompact tightens the spacing and stacks
// each label above its values, for narrow spots such as a tooltip.
export function ChangeList({ changes, subjectKind, isCompact = false }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const lineProps = { subjectKind, isCompact };

  return (
    <Box component="ul" sx={[styles.changes, isCompact && styles.compactChanges]}>
      {
        groupByAbility(changes).map((group, index) => (
          group.ability
            ? (
                <Box component="li" key={index} sx={[styles.group, isCompact && styles.compactGroup]}>
                  <Typography variant="caption" component="p" sx={styles.abilityName}>
                    {group.ability}
                  </Typography>
                  <Box component="ul" sx={[styles.changes, isCompact && styles.compactChanges]}>
                    <ChangeLines changes={group.changes} {...lineProps} />
                  </Box>
                </Box>
              )
            : <ChangeLines key={index} changes={group.changes} {...lineProps} />
        ))
      }
    </Box>
  );
}

function ChangeLines({ changes, subjectKind, isCompact }) {
  return changes.map((change, index) => (
    <ChangeLine key={index} change={change} subjectKind={subjectKind} isCompact={isCompact} />
  ));
}

function getStyles(theme) {
  return {
    changes: {
      display: 'flex',
      flexDirection: 'column',
      m: 0,
      p: 0,
      listStyle: 'none',
      gap: 1.25,
    },
    compactChanges: {
      gap: 0.75,
    },
    // An ability's changes sit under its name, set in from a rule so they read as one group.
    group: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.75,
      pl: 1.5,
      borderLeft: `2px solid ${theme.palette.divider}`,
    },
    compactGroup: {
      gap: 0.5,
    },
    abilityName: {
      color: theme.palette.secondary.main,
      fontWeight: 600,
      letterSpacing: theme.typography.overline.letterSpacing,
      textTransform: 'uppercase',
    },
  };
}
