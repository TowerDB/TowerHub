import CloseIcon from '@mui/icons-material/Close';
import MenuIcon from '@mui/icons-material/Menu';
import {
  Box,
  Container,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
} from '@mui/material';
import { NavLink } from 'react-router';
import { useState } from 'react';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { Brand } from './Brand';
import { navigationLinks } from './navigation';

const mobileLinks = [{ label: 'Home', to: '/' }, ...navigationLinks];

export function MobileNavigation() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [open, setOpen] = useState(false);

  function closeDrawer() {
    setOpen(false);
  }

  return (
    <>
      <IconButton aria-label="Open navigation" onClick={() => setOpen(true)} sx={styles.menuButton}>
        <MenuIcon />
      </IconButton>
      <Drawer open={open} onClose={closeDrawer} slotProps={{ paper: { sx: styles.paper } }}>
        <Container sx={styles.header}>
          <Toolbar disableGutters sx={styles.toolbar}>
            <IconButton aria-label="Close navigation" onClick={closeDrawer} sx={styles.closeButton}>
              <CloseIcon />
            </IconButton>
            <Typography variant="h5" component="h2">Menu</Typography>
          </Toolbar>
        </Container>
        <Container component="nav" aria-label="Site navigation" sx={styles.nav}>
          <List component="div" disablePadding>
            {
              mobileLinks.map((link, index) => (
                <Box key={link.to} sx={styles.item(index + 1)}>
                  <ListItemButton
                    component={NavLink}
                    to={link.to}
                    end={link.to === '/'}
                    onClick={closeDrawer}
                    sx={styles.link}
                  >
                    <ListItemText primary={link.label} slotProps={{ primary: { variant: 'h5' } }} />
                  </ListItemButton>
                  <Divider />
                </Box>
              ))
            }
          </List>
          <Box sx={styles.brand}>
            <Brand />
          </Box>
        </Container>
      </Drawer>
    </>
  );
}

function getStyles(theme) {
  const { keyframes, duration, easing, stagger } = theme.tokens.motion;

  return {
    // Pulled toward the edge so the icon sits as far in as the account avatar does on the right.
    menuButton: {
      display: { xs: 'inline-flex', lg: 'none' },
      ml: -0.75,
      minWidth: theme.spacing(5.5),
      minHeight: theme.spacing(5.5),
      color: theme.palette.text.primary,
    },
    paper: {
      width: '100%',
      height: '100dvh',
      pt: 'env(safe-area-inset-top)',
      overflow: 'hidden',
      bgcolor: theme.palette.background.default,
      backgroundImage: theme.tokens.gradients.page,
    },
    header: {
      flexShrink: 0,
      borderBottom: `1px solid ${theme.palette.divider}`,
    },
    toolbar: {
      minHeight: theme.tokens.layout.headerHeight,
      height: theme.tokens.layout.headerHeight,
      gap: 1,
    },
    // Lands where the menu button was.
    closeButton: {
      ml: -0.75,
      minWidth: theme.spacing(5.5),
      minHeight: theme.spacing(5.5),
      color: theme.palette.text.primary,
    },
    nav: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      overflowY: 'auto',
      pt: 1,
      pb: `calc(${theme.spacing(3)} + env(safe-area-inset-bottom))`,
    },
    // The links rise in one after another each time the menu opens.
    item: (order) => entrance(theme, order),
    // Rests at the bottom of the screen, or after the last link once the list scrolls.
    brand: {
      flexShrink: 0,
      mt: 'auto',
      mb: 3,
      animation: `${keyframes.fade} ${duration.long}ms ${easing.enter} ${(mobileLinks.length + 1) * stagger}ms both`,
    },
    link: {
      'minHeight': theme.spacing(6),
      // NavLink adds the active class on the link's route and any page under it.
      '&.active': {
        color: theme.tokens.colors.navigationActive,
        textShadow: theme.tokens.shadows.textGlow,
      },
    },
  };
}
