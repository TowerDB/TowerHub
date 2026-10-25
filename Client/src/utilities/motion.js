// The site's entrance: a rise into place out of a blur. Siblings pass their order so they arrive
// one after another, and fill mode both keeps each one hidden through its delay.
export function entrance(theme, order = 0) {
  const { keyframes, duration, easing, stagger } = theme.tokens.motion;

  return {
    animation: `${keyframes.rise} ${duration.enter}ms ${easing.enter} ${order * stagger}ms both`,
  };
}

// A gentle fade for something that appears in place, such as a form opening or a figure changing.
export function fade(theme) {
  const { keyframes, duration, easing } = theme.tokens.motion;

  return {
    animation: `${keyframes.fade} ${duration.short}ms ${easing.enter} both`,
  };
}

// Points at an element that is already on the page, with a glow that fades from its background.
export function highlight(theme) {
  const { keyframes, duration, easing } = theme.tokens.motion;

  return {
    animation: `${keyframes.highlight} ${duration.long}ms ${easing.enter} both`,
  };
}
