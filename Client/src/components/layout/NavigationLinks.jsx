import { Box, Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { getEternalIcon } from '../../utilities/gameArt';
import { useTheme } from '../../utilities/hooks/useTheme';

export function NavigationLinks({ groups, eternals = [], onNavigate, menu = false }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.groups}>
      {
        groups.map((group) => (
          <Box component="section" key={group.title} sx={styles.group}>
            <Typography variant="overline" sx={styles.heading}>{group.title}</Typography>
            <Box component="ul" sx={styles.list}>
              {
                group.items.map((item) => (
                  <li key={item.label}>
                    <NavigationLink
                      item={item}
                      menu={menu}
                      onNavigate={onNavigate}
                      styles={styles}
                    />
                  </li>
                ))
              }
            </Box>
            {
              group.showEternals && eternals.length > 0 && (
                <>
                  <Typography variant="caption" sx={styles.portraitHeading}>Jump to an Eternal</Typography>
                  <Box sx={styles.portraits}>
                    {
                      eternals.map((eternal) => (
                        <Link
                          key={eternal.slug}
                          component={RouterLink}
                          to={`/eternals/${eternal.slug}`}
                          onClick={onNavigate}
                          underline="none"
                          aria-label={`Open ${eternal.name}`}
                          title={eternal.name}
                          sx={styles.portrait}
                        >
                          <Box
                            component="img"
                            src={getEternalIcon(eternal.slug)}
                            alt=""
                            loading="lazy"
                            sx={styles.portraitImage}
                          />
                          <Typography variant="caption" noWrap sx={styles.portraitName}>{eternal.name}</Typography>
                        </Link>
                      ))
                    }
                  </Box>
                </>
              )
            }
          </Box>
        ))
      }
    </Box>
  );
}

function NavigationLink({ item, menu, onNavigate, styles }) {
  const linkProps = item.href
    ? { href: item.href, target: '_blank', rel: 'noopener noreferrer' }
    : { component: RouterLink, to: item.to };

  return (
    <Link
      {...linkProps}
      role={menu ? 'menuitem' : undefined}
      onClick={onNavigate}
      underline="none"
      sx={styles.link}
    >
      <Box sx={styles.linkText}>
        <Typography variant="body2">{item.label}</Typography>
        {item.description && <Typography variant="caption" sx={styles.description}>{item.description}</Typography>}
      </Box>
      {item.status && <Typography variant="caption" sx={styles.status}>{item.status}</Typography>}
    </Link>
  );
}

function getStyles(theme) {
  return {
    groups: {
      display: 'grid',
      gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(auto-fit, minmax(0, 1fr))' },
      gap: { xs: 2, sm: 3 },
      minWidth: 0,
    },
    group: {
      minWidth: 0,
    },
    heading: {
      display: 'block',
      mb: 0.5,
      color: theme.palette.text.secondary,
    },
    list: {
      display: 'grid',
      gap: 0.5,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
    link: {
      'display': 'flex',
      'alignItems': 'center',
      'justifyContent': 'space-between',
      'gap': 1,
      'minHeight': theme.spacing(5.5),
      'px': 1.25,
      'py': 0.5,
      'borderRadius': theme.tokens.radius.sm,
      'color': theme.palette.text.primary,
      '&:hover, &:focus-visible': {
        bgcolor: theme.palette.action.hover,
        color: theme.tokens.colors.navigationActive,
      },
      '&:focus-visible': {
        outline: `2px solid ${theme.tokens.colors.navigationActive}`,
        outlineOffset: 1,
      },
    },
    linkText: {
      display: 'flex',
      flexDirection: 'column',
      minWidth: 0,
    },
    description: {
      color: theme.palette.text.secondary,
    },
    status: {
      flexShrink: 0,
      color: theme.palette.secondary.main,
    },
    portraitHeading: {
      display: 'block',
      mt: 1.5,
      mb: 0.5,
      color: theme.palette.text.secondary,
    },
    portraits: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(64px, 1fr))',
      gap: 0.5,
    },
    portrait: {
      'display': 'flex',
      'flexDirection': 'column',
      'alignItems': 'center',
      'gap': 0.5,
      'minHeight': theme.spacing(8),
      'p': 0.5,
      'borderRadius': theme.tokens.radius.sm,
      'color': theme.palette.text.secondary,
      '&:hover, &:focus-visible': {
        bgcolor: theme.palette.action.hover,
        color: theme.tokens.colors.navigationActive,
      },
      '&:focus-visible': {
        outline: `2px solid ${theme.tokens.colors.navigationActive}`,
        outlineOffset: 1,
      },
    },
    portraitImage: {
      width: theme.spacing(4),
      height: theme.spacing(4),
      objectFit: 'cover',
      borderRadius: '50%',
    },
    portraitName: {
      maxWidth: '100%',
    },
  };
}
