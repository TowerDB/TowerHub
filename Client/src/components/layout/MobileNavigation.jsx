import CloseIcon from '@mui/icons-material/Close';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MenuIcon from '@mui/icons-material/Menu';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import {
  Box,
  Chip,
  Collapse,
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
import { Link as RouterLink, useLocation } from 'react-router';
import { useState } from 'react';
import { useTheme } from '../../utilities/hooks/useTheme';
import { Brand } from './Brand';
import { navigationSections } from './navigation';

export function MobileNavigation() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const activeSection = navigationSections.find((section) => isSectionActive(section, pathname));

  function openDrawer() {
    setExpanded(activeSection?.key ?? null);
    setOpen(true);
  }

  function closeDrawer() {
    setOpen(false);
  }

  function toggleSection(key) {
    setExpanded((current) => (current === key ? null : key));
  }

  return (
    <>
      <IconButton aria-label="Open navigation" onClick={openDrawer} sx={styles.menuButton}>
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
              navigationSections.map((section) => (
                <NavigationSection
                  key={section.key}
                  section={section}
                  currentPath={`${pathname}${search}`}
                  isActive={section === activeSection}
                  isExpanded={section.key === expanded}
                  onToggle={() => toggleSection(section.key)}
                  onNavigate={closeDrawer}
                  styles={styles}
                />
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

function NavigationSection({
  section,
  currentPath,
  isActive,
  isExpanded,
  onToggle,
  onNavigate,
  styles,
}) {
  return (
    <>
      <ListItemButton onClick={onToggle} sx={[styles.section, isActive && styles.activeSection]}>
        <ListItemText primary={section.label} slotProps={{ primary: { variant: 'h5' } }} />
        {
          isExpanded
            ? <ExpandLessIcon sx={styles.expandIcon} />
            : <ExpandMoreIcon sx={styles.expandIcon} />
        }
      </ListItemButton>
      <Collapse in={isExpanded} timeout="auto" unmountOnExit>
        <List component="div" disablePadding sx={styles.links}>
          {
            getLinks(section).map((link) => (
              <ListItemButton
                key={link.label}
                {...getLinkProps(link)}
                selected={link.to === currentPath}
                onClick={onNavigate}
                sx={styles.link}
              >
                <ListItemText primary={link.label} secondary={link.description} />
                {link.status ? <Chip variant="label" label={link.status} /> : null}
                {link.href ? <OpenInNewIcon fontSize="small" sx={styles.externalIcon} /> : null}
              </ListItemButton>
            ))
          }
        </List>
      </Collapse>
      <Divider />
    </>
  );
}

// The section's own page leads its links, unless one of them already goes there.
function getLinks(section) {
  const links = section.sections.flatMap((group) => group.items);
  return links.some((link) => link.to === section.to)
    ? links
    : [{ label: `Browse ${section.label}`, to: section.to }, ...links];
}

function getLinkProps(link) {
  return link.href
    ? { component: 'a', href: link.href, target: '_blank', rel: 'noopener noreferrer' }
    : { component: RouterLink, to: link.to };
}

// Matches on the path alone, so Items marks Wiki and a single build marks Builds.
function isSectionActive(section, pathname) {
  return getLinks(section).some((link) => {
    const path = link.to?.split('?')[0];
    return path !== undefined && (pathname === path || pathname.startsWith(`${path}/`));
  });
}

function getStyles(theme) {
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
    // Rests at the bottom of the screen, or after the last link once the list scrolls.
    brand: {
      flexShrink: 0,
      mt: 'auto',
      mb: 3,
    },
    section: {
      minHeight: theme.spacing(6),
    },
    activeSection: {
      color: theme.tokens.colors.navigationActive,
    },
    expandIcon: {
      color: theme.palette.text.secondary,
    },
    links: {
      ml: 2,
      mb: 1.5,
      pl: 1,
      borderLeft: `1px solid ${theme.palette.divider}`,
    },
    link: {
      'gap': 1,
      'minHeight': theme.spacing(5.5),
      'borderRadius': 1,
      '&.Mui-selected': {
        color: theme.tokens.colors.navigationActive,
      },
    },
    externalIcon: {
      color: theme.palette.text.secondary,
    },
  };
}
