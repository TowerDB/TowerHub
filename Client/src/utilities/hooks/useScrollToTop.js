import { useEffect, useEffectEvent } from 'react';
import { useLocation, useNavigationType } from 'react-router';

// Scrolls to the top of the page when the location changes.
export function useScrollToTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const scrollToTop = useEffectEvent(() => {
    if (navigationType !== 'POP') {
      window.scrollTo(0, 0);
    }
  });

  useEffect(() => {
    scrollToTop();
  }, [pathname]);
}
