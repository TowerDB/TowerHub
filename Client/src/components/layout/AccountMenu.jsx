import { Avatar, Box, Button, Divider, Menu, MenuItem, Skeleton, SvgIcon, Typography } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router';
import { useState } from 'react';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';

export function AccountMenu() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const location = useLocation();
  const { user, isLoading, signOut } = useCurrentUser();
  const [anchorEl, setAnchorEl] = useState(null);
  const signInUrl = `/api/auth/steam/login?returnUrl=${encodeURIComponent(location.pathname + location.search)}`;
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
                <MenuItem disabled sx={styles.menuItem}>
                  <Box sx={styles.plannedLabel}>
                    <Typography variant="body2">Saved Builds</Typography>
                    <Typography variant="caption" sx={styles.planned}>Planned</Typography>
                  </Box>
                </MenuItem>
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
              startIcon={<SteamIcon />}
              sx={styles.signIn}
            >
              <Box component="span" aria-hidden="true" sx={styles.signInText}>Sign in</Box>
            </Button>
          )
  );
}

function SteamIcon(props) {
  return (
    <SvgIcon {...props}>
      <path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z" />
    </SvgIcon>
  );
}

function getStyles(theme) {
  return {
    skeleton: {
      width: theme.spacing(4),
      height: theme.spacing(4),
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
    plannedLabel: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 2,
      width: '100%',
    },
    planned: {
      color: theme.palette.text.secondary,
    },
  };
}
