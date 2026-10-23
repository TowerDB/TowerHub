import { Box, Container, Link, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import logo from '../../assets/logo.webp';
import { useTheme } from '../../utilities/hooks/useTheme';

const sections = [
  {
    heading: 'Database',
    links: [
      { label: 'Eternals', to: '/eternals' },
      { label: 'Items', to: '/items' },
    ],
  },
  {
    heading: 'Content',
    links: [
      { label: 'Guides', to: '/guides' },
      { label: 'Builds', to: '/builds' },
      { label: 'News', to: '/news' },
    ],
  },
  {
    heading: 'About',
    links: [
      { label: 'Official Arkheron', href: 'https://www.arkheron.com/' },
      { label: 'Privacy Policy', to: '/privacy' },
    ],
  },
];

export function Footer() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box component="footer" sx={styles.root}>
      <Container sx={styles.content}>
        <Box sx={styles.top}>
          <Stack sx={styles.intro}>
            <Box sx={styles.brandRow}>
              <Box component="img" src={logo} alt="" width={130} height={160} sx={styles.logo} />
              <Typography variant="brand" sx={styles.brand}>TowerHub</Typography>
            </Box>
            <Typography variant="body2" sx={styles.tagline}>
              The Arkheron database and community hub.
            </Typography>
            <Typography variant="caption" sx={styles.copyright}>
              © {new Date().getFullYear()} TowerHub. Not affiliated with Bonfire Studios or
              Arkheron.
            </Typography>
          </Stack>
          <Box component="nav" sx={styles.sections}>
            {
              sections.map((section) => (
                <Stack key={section.heading}>
                  <Typography variant="overline" sx={styles.heading}>{section.heading}</Typography>
                  {
                    section.links.map((link) => {
                      const linkProps = link.href
                        ? { href: link.href, target: '_blank', rel: 'noopener noreferrer' }
                        : { component: RouterLink, to: link.to };

                      return (
                        <Link
                          key={link.label}
                          {...linkProps}
                          variant="body2"
                          underline="none"
                          sx={styles.link}
                        >
                          {link.label}
                        </Link>
                      );
                    })
                  }
                </Stack>
              ))
            }
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      mt: theme.tokens.layout.sectionGap,
      borderTop: `1px solid ${theme.palette.divider}`,
      background: theme.tokens.gradients.footer,
    },
    content: {
      pt: { xs: 4, md: 5 },
      pb: `calc(${theme.spacing(3)} + env(safe-area-inset-bottom))`,
    },
    top: {
      display: 'flex',
      flexDirection: { xs: 'column', md: 'row' },
      justifyContent: 'space-between',
      gap: 4,
    },
    intro: {
      gap: 1,
    },
    brandRow: {
      display: 'flex',
      alignItems: 'center',
      gap: 1,
    },
    logo: {
      height: theme.spacing(4),
      width: 'auto',
    },
    brand: {
      fontSize: '1rem',
    },
    tagline: {
      color: theme.palette.text.secondary,
    },
    // Two columns on a phone, so "Official Arkheron" doesn't wrap at 320px.
    sections: {
      display: 'grid',
      gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)' },
      columnGap: { xs: 3, md: 8 },
      rowGap: 3,
    },
    heading: {
      mb: 0.5,
      color: theme.palette.secondary.main,
      fontWeight: 700,
    },
    link: {
      'display': 'flex',
      'alignItems': 'center',
      'minHeight': theme.spacing(5.5),
      'color': theme.palette.text.secondary,
      'transition': theme.transitions.create('color'),
      '&:hover': {
        color: theme.palette.text.primary,
      },
      // Only touch screens need the 44px tap target.
      '@media (pointer: fine)': {
        minHeight: theme.spacing(3.5),
      },
    },
    copyright: {
      color: theme.palette.text.muted,
    },
  };
}
