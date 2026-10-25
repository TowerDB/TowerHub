import { Box, Button } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useTheme } from '../../utilities/hooks/useTheme';

export function SortToggle({ options, value, onChange }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box role="group" aria-label="Sort" sx={styles.root}>
      {
        options.map((option) => (
          <Button
            key={option.value}
            variant="outlined"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            sx={[styles.option, option.value === value && styles.chosen]}
          >
            {option.label}
          </Button>
        ))
      }
    </Box>
  );
}

function getStyles(theme) {
  const chosen = {
    color: theme.palette.primary.main,
    borderColor: theme.palette.primary.main,
    bgcolor: alpha(theme.palette.primary.main, 0.08),
    boxShadow: theme.tokens.shadows.glowSm,
  };

  return {
    // Options that don't fit scroll sideways. The padding leaves room for the chosen one's glow,
    // and the margin takes it back so the row lines up with what's around it.
    root: {
      display: 'flex',
      gap: 1,
      overflowX: 'auto',
      p: 0.5,
      m: -0.5,
    },
    // Phones share the row out between the options. 8px shorter than the theme's buttons.
    option: {
      'flex': { xs: '1 0 auto', sm: '0 0 auto' },
      'minHeight': theme.spacing(theme.tokens.layout.buttonHeight - 1),
      'fontFamily': theme.tokens.fonts.heading,
      'fontSize': theme.typography.button.fontSize,
      'fontWeight': 700,
      'letterSpacing': theme.typography.overline.letterSpacing,
      'textTransform': 'uppercase',
      'color': theme.palette.text.secondary,
      'bgcolor': theme.palette.background.paper,
      'borderColor': theme.palette.divider,
      'borderRadius': theme.tokens.radius.sm,
      '&:hover': {
        color: theme.palette.text.primary,
        bgcolor: theme.palette.background.paper,
        borderColor: theme.tokens.colors.borderStrong,
      },
    },
    chosen: {
      ...chosen,
      '&:hover': chosen,
    },
  };
}
