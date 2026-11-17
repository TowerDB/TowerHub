import { Box, Container } from '@mui/material';
import { Outlet, useLocation } from 'react-router';
import towerBackground from '../../assets/TowerBackground.webp';
import towerBackgroundDesktop from '../../assets/TowerBackgroundDesktop.webp';
import { useScrollToTop } from '../../utilities/hooks/useScrollToTop';
import { useTheme } from '../../utilities/hooks/useTheme';
import { Footer } from './Footer';
import { Header } from './Header';

// The frame around every page: header, content column and footer. `isLoading` is the first page's
// chunk still arriving: the footer waits, as it would sit under an empty column and then jump down
// when the page fills it.
export function Layout({ isLoading = false }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { pathname } = useLocation();
  // A single eternal's page carries its own key art.
  const hasBackdrop = !pathname.startsWith('/eternals/');
  useScrollToTop();

  return (
    <>
      {hasBackdrop ? <Box aria-hidden sx={styles.backdrop} /> : null}
      <Header />
      <Box component="main" sx={styles.main}>
        <Container sx={styles.content}>
          <Outlet />
        </Container>
      </Box>
      {isLoading ? null : <Footer />}
    </>
  );
}

function getStyles(theme) {
  return {
    backdrop: {
      position: 'fixed',
      inset: 0,
      top: theme.tokens.layout.backdropOffset,
      zIndex: -1,
      pointerEvents: 'none',
      backgroundImage: { xs: `url(${towerBackground})`, md: `url(${towerBackgroundDesktop})` },
      backgroundSize: 'cover',
      backgroundPosition: 'center top',
      opacity: theme.tokens.layout.backdropOpacity,
      maskImage: theme.tokens.gradients.backdropMask,
    },
    // Clips full-bleed sections, such as the home page's hero, at the screen's edges so they never
    // scroll sideways. Clip rather than hidden, so main doesn't become a scroll container.
    main: {
      flex: 1,
      width: '100%',
      overflowX: 'clip',
    },
    content: {
      pt: theme.tokens.layout.pageY,
      pb: { xs: 3, md: 2 },
    },
  };
}
