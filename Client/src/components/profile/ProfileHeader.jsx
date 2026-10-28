import { Avatar, Box, Skeleton, Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { LoadingRegion } from '../skeletons/LoadingRegion';
import { UsernameForm } from './UsernameForm';

// A user page needs a username, so only the signed-in user can be without one, and they choose it
// here in its place.
export function ProfileHeader({ user }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.root}>
      {/* Steam serves the avatar, and no-referrer keeps the page's address from it. */}
      <Avatar
        src={user.avatarUrl}
        alt={user.username ?? 'Your avatar'}
        slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
        sx={styles.avatar}
      />
      {
        user.username
          ? <Typography variant="h1" sx={styles.username}>{user.username}</Typography>
          : <UsernameForm />
      }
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
    username: {
      overflowWrap: 'anywhere',
    },
    usernameSkeleton: {
      typography: 'h1',
      width: '40%',
    },
  };
}
