import { useEffect } from 'react';
import { useTheme } from './useTheme';

// Keeps `rail` at a fixed place on screen as the page scrolls, easing between positions through
// its CSS transition on `translate`. `track` is the column it travels in. Sticky can't ease.
export function useFollowScroll(trackRef, railRef) {
  const theme = useTheme();

  // This whole thing is a little gross, but it makes the table of contents float nicely
  // I've kept it quarantined in case we decide to get rid of it
  useEffect(() => {
    const track = trackRef.current;
    const rail = railRef.current;
    const { railTop, railMinTop } = theme.tokens.layout;
    const wide = window.matchMedia(`(min-width: ${theme.breakpoints.values.md}px)`);
    let frame = 0;

    function update() {
      frame = 0;
      const { top: trackTop, height } = track.getBoundingClientRect();
      const top = Math.max(parseFloat(theme.spacing(railMinTop)), window.innerHeight * railTop);
      const follow = top - trackTop;
      // Hanging in the margin there is nothing beside the rail, so it holds its place at any
      // scroll. In a column it stays level with the text and stops at its end.
      const hanging = getComputedStyle(track).position === 'absolute';
      const stop = Math.max(height - rail.offsetHeight, 0);
      const offset = hanging ? follow : Math.min(Math.max(follow, 0), stop);

      rail.style.translate = wide.matches ? `0 ${offset}px` : 'none';
    }

    function schedule() {
      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    }

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [theme, trackRef, railRef]);
}
