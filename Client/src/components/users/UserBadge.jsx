import { Tooltip } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { BadgeIcon } from './BadgeIcon';

// The badge a user shows beside their name, as the API sends it, or nothing without one.
export function UserBadge({ badge, sx }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    badge && (
      <Tooltip title={badge.description} enterTouchDelay={0} leaveTouchDelay={3000} arrow>
        <BadgeIcon id={badge.id} sx={[styles.icon, sx]} />
      </Tooltip>
    )
  );
}

function getStyles() {
  return {
    icon: {
      ml: 0.5,
    },
  };
}
