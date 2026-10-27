import { Box, Card, CardActionArea, CardContent, Typography } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router';
import { PageMeta } from '../../components/layout/PageMeta';
import { NotFoundPage } from '../errors/NotFoundPage';
import { useTheme } from '../../utilities/hooks/useTheme';
import { sectionPages } from '../../components/layout/navigation';

export function SectionHubPage() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { pathname } = useLocation();
  const section = sectionPages[pathname.slice(1)];

  return (
    section
      ? (
          <Box component="section" aria-labelledby="section-heading" sx={styles.root}>
            <PageMeta title={section.title} description={section.description} />
            <Box>
              <Typography variant="h1" id="section-heading">{section.title}</Typography>
              <Typography sx={styles.description}>{section.description}</Typography>
            </Box>
            <Box component="ul" sx={styles.items}>
              {
                section.items.map((item) => (
                  <Box component="li" key={item.label} sx={styles.item}>
                    <Card sx={styles.card}>
                      <CardActionArea
                        component={item.href ? 'a' : RouterLink}
                        href={item.href}
                        to={item.to}
                        target={item.href ? '_blank' : undefined}
                        rel={item.href ? 'noopener noreferrer' : undefined}
                        sx={styles.action}
                      >
                        <CardContent>
                          <Typography variant="h5">{item.label}</Typography>
                          {item.status && <Typography variant="caption" sx={styles.status}>{item.status}</Typography>}
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  </Box>
                ))
              }
            </Box>
          </Box>
        )
      : <NotFoundPage />
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 3,
    },
    description: {
      mt: 1,
      color: theme.palette.text.secondary,
    },
    items: {
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' },
      gap: 2,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
    item: {
      minWidth: 0,
    },
    card: {
      height: '100%',
      border: `1px solid ${theme.palette.divider}`,
      bgcolor: theme.palette.background.paper,
    },
    action: {
      'minHeight': theme.spacing(11),
      '&:hover .MuiTypography-h5': {
        color: theme.tokens.colors.navigationActive,
      },
    },
    status: {
      color: theme.palette.text.secondary,
    },
  };
}
