import { Avatar, Box, Button, Link, Skeleton } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';
import { SteamIcon } from '../SteamIcon';

export function AccountMenu() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const location = useLocation();
  const { user, isLoading, signOut } = useCurrentUser();
  const signInUrl = `/api/auth/steam/login?returnUrl=${encodeURIComponent(location.pathname + location.search)}`;
  const name = user?.username;

  return (
    isLoading
      ? <Skeleton variant="circular" role="progressbar" aria-label="Loading your account" sx={styles.skeleton} />
      : user
        ? (
            <Box sx={styles.root}>
              <Link component={RouterLink} to="/profile" underline="none" sx={styles.profile}>
                <Avatar
                  src={user.avatarUrl}
                  alt={name ?? 'Your avatar'}
                  slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
                  sx={styles.avatar}
                />
              </Link>
              <Button variant="text" onClick={signOut} sx={styles.signOut}>Sign out</Button>
            </Box>
          )
        : <Button component="a" href={signInUrl} variant="text" startIcon={<SteamIcon />} sx={styles.signIn}>Sign in</Button>
  );
}

function getStyles(theme) {
  return {
    skeleton: {
      width: theme.spacing(4),
      height: theme.spacing(4),
    },
    root: {
      display: 'flex',
      alignItems: 'center',
      gap: 1,
      minWidth: 0,
    },
    profile: {
      display: 'flex',
      alignItems: 'center',
      gap: 1,
      minWidth: 0,
      minHeight: theme.spacing(5.5),
      color: theme.palette.text.primary,
    },
    avatar: {
      width: theme.spacing(4),
      height: theme.spacing(4),
      border: `1px solid ${theme.tokens.colors.borderStrong}`,
    },
    name: {
      display: { xs: 'none', sm: 'block' },
      maxWidth: theme.spacing(20),
      fontWeight: theme.typography.fontWeightMedium,
    },
    signOut: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
    signIn: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
      px: 2,
    },
  };
}
