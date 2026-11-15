import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import bulletImage from '../../assets/ui/bullet.webp';

export function MarkdownList({ ordered = false, children }) {
  const theme = useTheme();
  const styles = getStyles(theme, ordered);

  return <Box component={ordered ? 'ol' : 'ul'} sx={styles.root}>{children}</Box>;
}

function getStyles(theme, ordered) {
  return {
    root: {
      'my': 2.5,
      'pl': 3,
      'color': theme.palette.text.secondary,
      'lineHeight': 1.8,
      '& li': {
        mb: 1,
      },
      '& li::marker': {
        color: theme.palette.primary.main,
      },
      ...(!ordered && {
        'listStyle': 'none',
        'pl': 0,
        '& > li': {
          position: 'relative',
          pl: 3,
        },
        '& > li::before': {
          content: '""',
          position: 'absolute',
          left: 0,
          top: '0.5em',
          width: theme.spacing(2),
          height: theme.spacing(2),
          backgroundImage: `url(${bulletImage})`,
          backgroundSize: 'contain',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
        },
      }),
      // A list inside a list sits close under its item.
      '& ol, & ul': {
        mt: 1,
      },
    },
  };
}
