// The site's entrance: a rise into place out of a blur. Siblings pass their order so they arrive
// one after another, and fill mode both keeps each one hidden through its delay.
export function entrance(theme, order = 0) {
  const { keyframes, duration, easing, stagger } = theme.tokens.motion;

  return {
    animation: `${keyframes.rise} ${duration.enter}ms ${easing.enter} ${order * stagger}ms both`,
  };
}
