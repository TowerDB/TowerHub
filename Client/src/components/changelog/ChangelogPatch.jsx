import { Box, Typography } from '@mui/material';
import { ChangeLine } from './ChangeLine';
import { IconTile } from '../IconTile';
import { formatDay } from '../../utilities/date';
import { useTheme } from '../../utilities/hooks/useTheme';

const thumbnails = import.meta.glob('../../assets/eternals/*/thumbnail.webp', {
  eager: true,
  import: 'default',
});
// Kept as files rather than inlined, so every page's bundle doesn't carry all of them.
const abilityIcons = import.meta.glob('../../assets/eternals/*/ability.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});
const itemIcons = import.meta.glob('../../assets/items/*/icon.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});

const kindLabels = {
  Eternal: 'Eternal',
  Ability: 'Eternal ability',
  Item: 'Item',
};

// One patch on the changelog's timeline: its version and release date, then what it changed about
// each eternal, ability and item.
export function ChangelogPatch({ patch }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.root}>
      <Box sx={styles.rail}>
        <Box sx={styles.dot} />
        <Box sx={styles.line} />
      </Box>
      <Box sx={styles.body}>
        <Box sx={styles.header}>
          <Typography variant="h4" component="h3">{patch.version}</Typography>
          <Typography variant="caption" component="time" dateTime={patch.releasedOn} sx={styles.date}>
            {formatDay(patch.releasedOn)}
          </Typography>
        </Box>
        <Box component="ul" sx={styles.subjects}>
          {
            patch.subjects.map((subject) => (
              <ChangelogSubject key={`${subject.kind}-${subject.slug}`} subject={subject} />
            ))
          }
        </Box>
      </Box>
    </Box>
  );
}

// Laid out like a card's header, an icon beside its kind and name, with its changes below.
function ChangelogSubject({ subject }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box component="li" sx={styles.subject}>
      <Box sx={styles.identity}>
        <IconTile src={getIconUrl(subject)} aspectRatio="1" />
        <Box>
          <Typography variant="overline" component="p">
            {kindLabels[subject.kind]}
            {
              subject.isNew && (
                <>
                  <Box component="span" aria-hidden="true"> - </Box>
                  <Box component="span" sx={styles.new}>New</Box>
                </>
              )
            }
          </Typography>
          <Typography variant="h6" component="h4">{subject.name}</Typography>
        </Box>
      </Box>
      {
        subject.changes.length > 0 && (
          <Box component="ul" sx={styles.changes}>
            {
              groupByAbility(subject.changes).map((group, index) => (
                group.ability
                  ? (
                      <Box component="li" key={index} sx={styles.group}>
                        <Typography variant="caption" component="p" sx={styles.abilityName}>
                          {group.ability}
                        </Typography>
                        <Box component="ul" sx={styles.changes}>
                          {
                            group.changes.map((change, changeIndex) => (
                              <ChangeLine
                                key={changeIndex}
                                change={change}
                                subjectKind={subject.kind}
                              />
                            ))
                          }
                        </Box>
                      </Box>
                    )
                  : group.changes.map((change, changeIndex) => (
                      <ChangeLine key={`${index}-${changeIndex}`} change={change} subjectKind={subject.kind} />
                    ))
              ))
            }
          </Box>
        )
      }
    </Box>
  );
}

// This prevents duplicate ability names from rendering
function groupByAbility(changes) {
  return changes.reduce((groups, change) => {
    const last = groups[groups.length - 1];
    if (last && last.ability === change.ability) {
      last.changes.push(change);
    }
    else {
      groups.push({ ability: change.ability, changes: [change] });
    }
    return groups;
  }, []);
}

function getIconUrl(subject) {
  return subject.kind === 'Eternal'
    ? thumbnails[`../../assets/eternals/${subject.slug}/thumbnail.webp`]
    : subject.kind === 'Ability'
      ? abilityIcons[`../../assets/eternals/${subject.slug}/ability.webp`]
      : itemIcons[`../../assets/items/${subject.slug}/icon.webp`];
}

function getStyles(theme) {
  const list = {
    display: 'flex',
    flexDirection: 'column',
    m: 0,
    p: 0,
    listStyle: 'none',
  };

  return {
    // The rail runs down the left, with a dot at each patch, and the patch's content beside it.
    root: {
      display: 'grid',
      gridTemplateColumns: 'auto minmax(0, 1fr)',
      columnGap: { xs: 2, md: 3 },
    },
    rail: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
    },
    // Lined up with the middle of the version beside it.
    dot: {
      flexShrink: 0,
      width: theme.spacing(1.25),
      height: theme.spacing(1.25),
      mt: 1,
      bgcolor: theme.palette.primary.main,
      borderRadius: '50%',
      boxShadow: theme.tokens.shadows.glowSm,
    },
    line: {
      flex: 1,
      width: '1px',
      mt: 1,
      bgcolor: theme.palette.divider,
    },
    body: {
      minWidth: 0,
      pb: { xs: 4, md: 5 },
    },
    header: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'baseline',
      columnGap: 1.5,
    },
    date: {
      color: theme.palette.text.secondary,
    },
    subjects: {
      ...list,
      gap: 2.5,
      mt: 2,
    },
    // The subject on the left, with its changes listed beside it once there's room.
    subject: {
      display: 'grid',
      gridTemplateColumns: {
        xs: 'minmax(0, 1fr)',
        md: `${theme.spacing(32)} minmax(0, 1fr)`,
      },
      alignItems: 'start',
      columnGap: 3,
      rowGap: 1,
    },
    identity: {
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
    },
    new: {
      color: theme.palette.primary.main,
    },
    changes: {
      ...list,
      gap: 1.25,
    },
    // An ability's changes sit under its name, set in from a rule so they read as one group.
    group: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.75,
      pl: 1.5,
      borderLeft: `2px solid ${theme.palette.divider}`,
    },
    abilityName: {
      color: theme.palette.primary.main,
      fontWeight: 600,
      letterSpacing: theme.typography.overline.letterSpacing,
      textTransform: 'uppercase',
    },
  };
}
