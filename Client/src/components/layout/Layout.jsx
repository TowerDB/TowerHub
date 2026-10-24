import { Box, Container } from '@mui/material';
import { Outlet } from 'react-router';
import { useScrollToTop } from '../../utilities/hooks/useScrollToTop';
import { useTheme } from '../../utilities/hooks/useTheme';
import { Footer } from './Footer';
import { Header } from './Header';

// The frame around every page: header, content column and footer.
export function Layout() {
  const theme = useTheme();
  const styles = getStyles(theme);
  useScrollToTop();

  return (
    <>
      <Header />
      <Box component="main" sx={styles.main}>
        <Container sx={styles.content}>
          <Outlet />
        </Container>
      </Box>
      <Footer />
    </>
  );
}

function getStyles(theme) {
  return {
    main: {
      flex: 1,
      width: '100%',
    },
    content: {
      py: theme.tokens.layout.pageY,
    },
  };
}
