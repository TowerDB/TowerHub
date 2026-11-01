import AdminIcon from '@mui/icons-material/LocalPolice';
import CreatorIcon from '@mui/icons-material/VerifiedOutlined';
import { Tooltip } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

const roleBadges = {
  Admin: { Icon: AdminIcon, label: 'This user is an administrator', color: 'secondary' },
  Creator: { Icon: CreatorIcon, label: 'This user is a creator', color: 'primary' },
};

// `role` is the user's role as the API names it. Only admins and creators get an icon.
export function RoleBadge({ role, sx }) {
  const theme = useTheme();
  const badge = roleBadges[role];
  const styles = getStyles(theme, badge);

  return (
    badge && (
      <Tooltip title={badge.label} enterTouchDelay={0} leaveTouchDelay={3000} arrow>
        <badge.Icon fontSize="inherit" sx={[styles.icon, sx]} />
      </Tooltip>
    )
  );
}

function getStyles(theme, badge) {
  return {
    icon: {
      ml: 0.5,
      fontSize: '1.25em',
      // Sits on the baseline, dropped a little so the icon's centre meets the text's.
      verticalAlign: '-0.15em',
      color: badge && theme.palette[badge.color].main,
    },
  };
}
