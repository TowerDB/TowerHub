import { Box, Tooltip, Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { BadgeIcon } from './BadgeIcon';

// The badge a user shows beside their name, as the API sends it, or nothing without one.
export function UserBadge({ badge, sx }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    badge && (
      <Tooltip
        title={<BadgeTooltip badge={badge} />}
        enterTouchDelay={0}
        leaveTouchDelay={3000}
        arrow
      >
        <BadgeIcon id={badge.id} sx={[styles.icon, sx]} />
      </Tooltip>
    )
  );
}

function BadgeTooltip({ badge }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box>
      <Typography variant="caption" component="p" sx={styles.name}>{badge.name}</Typography>
      <Typography variant="caption" component="p">{badge.description}</Typography>
    </Box>
  );
}

function getStyles(theme) {
  return {
    icon: {
      ml: 0.5,
    },
    name: {
      fontWeight: theme.typography.fontWeightBold,
      color: theme.palette.secondary.main,
    },
  };
}
