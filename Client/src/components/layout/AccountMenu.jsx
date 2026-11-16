import { Avatar, Box, Button, Divider, Menu, MenuItem, Skeleton, SvgIcon } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router';
import { useState } from 'react';
import { isAdmin } from '../../utilities/content/permissions';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';

export function AccountMenu() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const location = useLocation();
  const { user, isLoading, signOut } = useCurrentUser();
  const [anchorEl, setAnchorEl] = useState(null);
  const signInUrl = `/api/auth/discord/login?returnUrl=${encodeURIComponent(location.pathname + location.search)}`;
  const name = user?.username;

  function closeMenu() {
    setAnchorEl(null);
  }

  async function handleSignOut() {
    closeMenu();
    await signOut();
  }

  return (
    isLoading
      ? <Skeleton variant="circular" role="progressbar" aria-label="Loading your account" sx={styles.skeleton} />
      : user
        ? (
            <>
              <Button
                aria-label={name ? `Account menu for ${name}` : 'Account menu'}
                aria-haspopup="menu"
                aria-expanded={Boolean(anchorEl)}
                aria-controls={anchorEl ? 'account-menu' : undefined}
                onClick={(event) => setAnchorEl(event.currentTarget)}
                sx={styles.accountButton}
              >
                <Avatar
                  src={user.avatarUrl}
                  alt={name ?? 'Your avatar'}
                  slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
                  sx={styles.avatar}
                />
              </Button>
              <Menu
                id="account-menu"
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={closeMenu}
                slotProps={{ paper: { sx: styles.menu } }}
              >
                <MenuItem component={RouterLink} to="/profile" onClick={closeMenu} sx={styles.menuItem}>
                  Profile
                </MenuItem>
                {
                  isAdmin(user) && (
                    <MenuItem component={RouterLink} to="/reports" onClick={closeMenu} sx={styles.menuItem}>
                      Reports
                    </MenuItem>
                  )
                }
                <Divider />
                <MenuItem onClick={handleSignOut} sx={styles.menuItem}>Sign out</MenuItem>
              </Menu>
            </>
          )
        : (
            <Button
              component="a"
              href={signInUrl}
              variant="text"
              aria-label="Sign in"
              startIcon={<DiscordIcon />}
              sx={styles.signIn}
            >
              <Box component="span" aria-hidden="true" sx={styles.signInText}>Sign in</Box>
            </Button>
          )
  );
}

function DiscordIcon(props) {
  return (
    <SvgIcon {...props}>
      <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
    </SvgIcon>
  );
}

function getStyles(theme) {
  return {
    // The 44px the button takes, so the header doesn't shift when the account loads.
    skeleton: {
      width: theme.spacing(4),
      height: theme.spacing(4),
      m: 0.75,
    },
    accountButton: {
      minWidth: theme.spacing(5.5),
      minHeight: theme.spacing(5.5),
      p: 0.5,
      borderRadius: '50%',
      color: theme.palette.text.primary,
    },
    avatar: {
      width: theme.spacing(4),
      height: theme.spacing(4),
      border: `1px solid ${theme.tokens.colors.borderStrong}`,
    },
    menu: {
      minWidth: theme.spacing(22),
      border: `1px solid ${theme.palette.divider}`,
      boxShadow: theme.tokens.shadows.panel,
    },
    signIn: {
      'minWidth': theme.spacing(5.5),
      'minHeight': theme.spacing(5.5),
      'px': { xs: 0.5, lg: 1.5 },
      '& .MuiButton-startIcon': {
        mr: { xs: 0, lg: 1 },
      },
    },
    signInText: {
      display: { xs: 'none', lg: 'inline' },
    },
    menuItem: {
      minHeight: theme.spacing(5.5),
    },
  };
}
