import { Box, Typography } from '@mui/material';
import { Fragment } from 'react';
import { toNumeral, withUnits } from '../../utilities/game/abilityLevels';
import { useTheme } from '../../utilities/hooks/useTheme';

export function ChangeLine({ change, subjectKind, isCompact = false }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const label = getLabel(change);
  const sentence = getSentence(change, subjectKind);
  const hasLabel = Boolean(label);

  return (
    <Box component="li" sx={[styles.root, isCompact && styles.compact]}>
      {
        hasLabel && (
          <Typography variant="caption" component="div" sx={styles.label}>
            {label}
          </Typography>
        )
      }
      <Typography variant="body2" component="div" sx={[styles.values, !hasLabel && styles.wide]}>
        {
          sentence ?? change.values.map((value) => (
            <ChangeValue key={value.level ?? 0} change={change} value={value} />
          ))
        }
      </Typography>
    </Box>
  );
}

function ChangeValue({ change, value }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  // The highlight shows what changed in text that was already there, so new text reads plainly.
  const marksAdded = !value.runs?.every((run) => run.kind === 'Added');

  return (
    <Box component="span" sx={styles.value}>
      {
        value.level && (
          <Box component="span" sx={[styles.level, styles.levelColors[value.level]]}>
            {toNumeral(value.level)}
          </Box>
        )
      }
      {
        value.runs
          ? value.runs.map((run, index) => (
              run.kind === 'Added' && marksAdded
                ? <Box component="ins" key={index} sx={styles.added}>{run.text}</Box>
                : run.kind === 'Removed'
                  ? <Box component="del" key={index} sx={styles.removed}>{run.text}</Box>
                  : <Fragment key={index}>{run.text}</Fragment>
            ))
          : (
              <>
                <Box component="span" sx={styles.before}>{format(change, value.before)}</Box>
                <Box component="span" sx={styles.arrow}>→</Box>
                <Box component="span" sx={styles.after}>{format(change, value.after)}</Box>
              </>
            )
      }
    </Box>
  );
}

function getLabel(change) {
  const labels = {
    Damage: 'Damage',
    MaxStackCount: 'Max stack',
    Mechanic: change.name,
    SetBonusDescription: 'Set bonus',
    Stat: change.name,
    UpgradeEffect: 'Upgrade',
  };
  return labels[change.property] ?? null;
}

// The whole change in words, for the ones whose values don't need showing. Null for the rest.
function getSentence(change, subjectKind) {
  const [value] = change.values;

  switch (change.property) {
    case 'IsActive':
      return subjectKind === 'Eternal'
        ? (value.after === 'true' ? 'Entered rotation' : 'Left rotation')
        : (value.after === 'true' ? 'Added to the game' : 'Removed from the game');
    case 'Ability':
      return `New ability: ${change.name}`;
    case 'Mechanic':
      return describeMechanic(change.kind, value);
    default:
      return null;
  }
}

// A mechanic's value is the level that unlocks it.
function describeMechanic(kind, value) {
  if (kind === 'Removed') {
    return 'Removed';
  }
  else if (kind === 'Added') {
    return Number(value.after) > 1 ? `Added, unlocks at ${toNumeral(Number(value.after))}` : 'Added';
  }
  else {
    return `Unlocks at ${toNumeral(Number(value.after))}, was ${toNumeral(Number(value.before))}`;
  }
}

// A value the version didn't have shows as a dash.
function format(change, value) {
  return value === null
    ? '—'
    : change.property === 'Stat'
      ? withUnits(value, change.unit)
      : value;
}

function getStyles(theme) {
  return {
    // The label sits beside its values once there's room, and above them on phones.
    root: {
      display: 'grid',
      gridTemplateColumns: {
        xs: 'minmax(0, 1fr)',
        sm: `${theme.spacing(28)} minmax(0, 1fr)`,
      },
      alignItems: 'end',
      columnGap: 2,
      rowGap: 0.25,
    },
    // Names every breakpoint root does, or root's wider layout would still apply from sm up.
    compact: {
      gridTemplateColumns: {
        xs: 'minmax(0, 1fr)',
        sm: 'minmax(0, 1fr)',
      },
    },
    label: {
      color: theme.palette.text.secondary,
      fontWeight: 600,
      letterSpacing: theme.typography.overline.letterSpacing,
      textTransform: 'uppercase',
    },
    values: {
      display: 'flex',
      flexWrap: 'wrap',
      columnGap: 2,
      rowGap: 0.25,
    },
    wide: {
      gridColumn: '1 / -1',
    },
    value: {
      minWidth: 0,
    },
    level: {
      mr: 0.75,
      fontFamily: theme.tokens.fonts.heading,
      fontWeight: 700,
      color: theme.palette.text.secondary,
    },
    levelColors: {
      2: { color: theme.tokens.levelColors[2] },
      3: { color: theme.tokens.levelColors[3] },
    },
    before: {
      color: theme.palette.text.secondary,
    },
    arrow: {
      mx: 0.75,
      color: theme.palette.text.muted,
    },
    after: {
      fontWeight: 600,
    },
    added: {
      color: theme.palette.primary.light,
      fontWeight: 600,
      textDecoration: 'none',
    },
    removed: {
      color: theme.palette.text.muted,
    },
  };
}
