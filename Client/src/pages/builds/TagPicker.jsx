import { Box, Chip, Typography } from '@mui/material';
import { buildTags, getTagLabel, maxTags } from '../../utilities/game/builds';
import { useTheme } from '../../utilities/hooks/useTheme';

export function TagPicker({ value, onChange }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const isFull = value.length >= maxTags;

  function toggle(tag) {
    onChange(value.includes(tag)
      ? value.filter((chosen) => chosen !== tag)
      : buildTags.filter((candidate) => candidate === tag || value.includes(candidate)));
  }

  return (
    <Box component="fieldset" sx={styles.root}>
      <Typography component="legend" variant="body2" sx={styles.legend}>
        Select up to {maxTags} tags
      </Typography>
      <Box sx={styles.chips}>
        {
          buildTags.map((tag) => (
            <Chip
              key={tag}
              variant="label"
              label={getTagLabel(tag)}
              aria-pressed={value.includes(tag)}
              disabled={isFull && !value.includes(tag)}
              onClick={() => toggle(tag)}
              sx={[styles.chip, value.includes(tag) && styles.chosen]}
            />
          ))
        }
      </Box>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      m: 0,
      p: 0,
      border: 'none',
    },
    legend: {
      mb: 1.5,
      p: 0,
      color: theme.palette.text.secondary,
    },
    chips: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 1.5,
    },
    chip: {
      'position': 'relative',
      'color': theme.palette.text.secondary,
      '&:hover, &.Mui-focusVisible': {
        bgcolor: theme.palette.background.default,
        borderColor: theme.palette.secondary.main,
      },
      // Stretches the tap area to 44px tall without making the chip look any bigger.
      '&::after': {
        content: '""',
        position: 'absolute',
        inset: `-${theme.spacing(1.25)} 0`,
      },
    },
    chosen: {
      color: theme.palette.secondary.main,
      borderColor: theme.palette.secondary.main,
    },
  };
}
