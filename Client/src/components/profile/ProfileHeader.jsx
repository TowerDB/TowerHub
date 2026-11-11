import { Alert, Avatar, Box, Skeleton, Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { LoadingRegion } from '../skeletons/LoadingRegion';
import { RoleBadge } from '../users/RoleBadge';
import { UsernameForm } from './UsernameForm';

// A user page needs a username, so only the signed-in user can be without one, and they choose it
// here in its place. Children, such as an admin's controls, sit at the end.
export function ProfileHeader({ user, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.root}>
      {/* Discord serves the avatar, and no-referrer keeps the page's address from it. */}
      <Avatar
        src={user.avatarUrl}
        alt={user.username ?? 'Your avatar'}
        slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
        sx={styles.avatar}
      />
      <Box sx={styles.identity}>
        {
          user.username
            ? (
                <Typography variant="h1" sx={styles.username}>
                  {user.username}
                  <RoleBadge role={user.role} sx={styles.badge} />
                </Typography>
              )
            : <UsernameForm />
        }
        {user.isBanned && <Alert severity="error" sx={styles.banned}>This user is banned.</Alert>}
      </Box>
      {children && <Box sx={styles.actions}>{children}</Box>}
    </Box>
  );
}

export function ProfileHeaderSkeleton() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <LoadingRegion label="Loading user" sx={styles.root}>
      <Skeleton variant="circular" sx={styles.avatar} />
      <Skeleton variant="text" sx={styles.usernameSkeleton} />
    </LoadingRegion>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      width: '100%',
    },
    avatar: {
      flexShrink: 0,
      width: theme.spacing(10),
      height: theme.spacing(10),
      border: `1px solid ${theme.tokens.colors.borderStrong}`,
    },
    identity: {
      flex: 1,
      minWidth: 0,
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
    },
    username: {
      overflowWrap: 'anywhere',
    },
    // The heading is much larger than the text the badge is sized for elsewhere.
    badge: {
      ml: 1,
      fontSize: '0.85em',
    },
    // Only as wide as its message.
    banned: {
      alignSelf: 'flex-start',
    },
    actions: {
      flexShrink: 0,
      ml: 'auto',
    },
    usernameSkeleton: {
      typography: 'h1',
      width: '40%',
    },
  };
}
