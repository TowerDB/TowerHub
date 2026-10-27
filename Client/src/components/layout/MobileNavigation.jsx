import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Box, Collapse, IconButton, Link } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router';
import { useState } from 'react';
import { useTheme } from '../../utilities/hooks/useTheme';
import { navigationSections } from './navigation';
import { NavigationLinks } from './NavigationLinks';

export function MobileNavigation({ open, eternals = [], onNavigate }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { pathname } = useLocation();
  const [expanded, setExpanded] = useState('builds');

  function toggleSection(key) {
    setExpanded((current) => (current === key ? null : key));
  }

  return (
    <Collapse in={open} unmountOnExit sx={styles.collapse}>
      <Box
        component="nav"
        id="mobile-primary-navigation"
        aria-label="Mobile primary navigation"
        sx={styles.navigation}
      >
        {
          navigationSections.map((section) => (
            <Box key={section.key} sx={styles.section}>
              <Box sx={styles.sectionHeader}>
                <Link
                  component={RouterLink}
                  to={section.to}
                  underline="none"
                  aria-current={isSectionActive(section.key, pathname) ? 'page' : undefined}
                  onClick={onNavigate}
                  sx={styles.sectionLink}
                >
                  {section.label}
                </Link>
                <IconButton
                  aria-label={`${expanded === section.key ? 'Collapse' : 'Expand'} ${section.label}`}
                  aria-expanded={expanded === section.key}
                  onClick={() => toggleSection(section.key)}
                  sx={styles.expand}
                >
                  <ExpandMoreIcon
                    sx={expanded === section.key ? styles.expanded : undefined}
                  />
                </IconButton>
              </Box>
              <Collapse in={expanded === section.key} unmountOnExit>
                <Box sx={styles.sectionContent}>
                  <NavigationLinks
                    sections={section.sections}
                    eternals={eternals}
                    onNavigate={onNavigate}
                  />
                  <Link
                    component={RouterLink}
                    to={section.to}
                    underline="none"
                    onClick={onNavigate}
                    sx={styles.allLink}
                  >
                    Browse {section.label} <span aria-hidden="true">→</span>
                  </Link>
                </Box>
              </Collapse>
            </Box>
          ))
        }
      </Box>
    </Collapse>
  );
}

function isSectionActive(key, pathname) {
  if (key === 'wiki') {
    return pathname === '/wiki' || pathname === '/items' || pathname.startsWith('/items/');
  }

  const sectionPath = `/${key}`;
  return pathname === sectionPath || pathname.startsWith(`${sectionPath}/`);
}

function getStyles(theme) {
  return {
    collapse: {
      display: { xs: 'block', lg: 'none' },
    },
    navigation: {
      display: 'flex',
      flexDirection: 'column',
      maxHeight: `calc(100dvh - ${theme.tokens.layout.headerHeight}px)`,
      overflowY: 'auto',
      borderTop: `1px solid ${theme.palette.divider}`,
      pb: 1,
    },
    section: {
      borderBottom: `1px solid ${theme.palette.divider}`,
    },
    sectionHeader: {
      display: 'flex',
      alignItems: 'center',
      minHeight: theme.spacing(6),
    },
    sectionLink: {
      'display': 'flex',
      'alignItems': 'center',
      'flex': 1,
      'alignSelf': 'stretch',
      'px': 2,
      'color': theme.palette.text.primary,
      '&[aria-current="page"]': {
        color: theme.tokens.colors.navigationActive,
      },
    },
    expand: {
      minWidth: theme.spacing(5.5),
      minHeight: theme.spacing(5.5),
      mr: 1,
      color: theme.palette.text.secondary,
    },
    expanded: {
      transform: 'rotate(180deg)',
    },
    sectionContent: {
      px: 1,
      pb: 1,
    },
    allLink: {
      display: 'flex',
      justifyContent: 'flex-end',
      gap: 1,
      minHeight: theme.spacing(5.5),
      alignItems: 'center',
      px: 1.5,
      color: theme.tokens.colors.navigationActive,
    },
  };
}
