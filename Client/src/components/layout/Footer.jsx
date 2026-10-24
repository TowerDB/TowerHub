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
      { label: 'Contact', href: 'mailto:support@towerhub.io', isEmail: true },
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
              <Box component="img" src={logo} alt="" width={134} height={192} sx={styles.logo} />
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
                <Stack key={section.heading} sx={styles.section}>
                  <Typography variant="overline" sx={styles.heading}>{section.heading}</Typography>
                  {
                    section.links.map((link) => {
                      const externalProps = link.isEmail
                        ? { href: link.href }
                        : { href: link.href, target: '_blank', rel: 'noopener noreferrer' };
                      const linkProps = link.href
                        ? externalProps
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
      pt: { xs: 3, md: 4 },
      pb: `calc(${theme.spacing(2)} + env(safe-area-inset-bottom))`,
    },
    top: {
      display: 'flex',
      flexDirection: { xs: 'column', md: 'row' },
      justifyContent: 'space-between',
      gap: 4,
    },
    intro: {
      gap: 1,
      alignItems: { xs: 'center', md: 'flex-start' },
      textAlign: { xs: 'center', md: 'left' },
    },
    brandRow: {
      display: 'flex',
      flexDirection: { xs: 'column', md: 'row' },
      alignItems: 'center',
      gap: { xs: 1.5, md: 1 },
    },
    logo: {
      height: { xs: theme.spacing(12), md: theme.spacing(4) },
      width: 'auto',
    },
    brand: {
      fontSize: { xs: '1.5rem', md: '1rem' },
    },
    tagline: {
      color: theme.palette.text.secondary,
    },
    // Equal columns; minmax(0, ...) keeps a long label from widening its column.
    sections: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      columnGap: { xs: 2, md: 8 },
      rowGap: 3,
    },
    section: {
      alignItems: { xs: 'center', md: 'flex-start' },
    },
    heading: {
      mb: 0.5,
      color: theme.palette.secondary.main,
      fontWeight: 700,
    },
    link: {
      'display': 'flex',
      'alignItems': 'center',
      'justifyContent': { xs: 'center', md: 'flex-start' },
      'position': 'relative',
      'minHeight': theme.spacing(4),
      'color': theme.palette.text.secondary,
      'transition': theme.transitions.create('color'),
      '&:hover': {
        color: theme.palette.text.primary,
      },
      // Tight rows, with the 44px tap target kept by growing the hit area past the row.
      '&::after': {
        content: '""',
        position: 'absolute',
        inset: `-${theme.spacing(0.75)} 0`,
      },
      // Only touch screens need the 44px tap target.
      '@media (pointer: fine)': {
        'minHeight': theme.spacing(3.5),
        '&::after': {
          display: 'none',
        },
      },
    },
    copyright: {
      color: theme.palette.text.muted,
    },
  };
}
