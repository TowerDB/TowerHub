import '@fontsource/rajdhani/500.css';
import '@fontsource/rajdhani/600.css';
import '@fontsource/rajdhani/700.css';
import '@fontsource-variable/inter';
import { createTheme, keyframes, responsiveFontSizes } from '@mui/material/styles';

const colors = {
  background: '#05070d',
  surface: '#0b0e17',
  panel: 'rgba(18, 24, 38, 0.55)',
  panelElevated: 'rgba(24, 32, 48, 0.7)',
  scrim: 'rgba(5, 7, 13, 0.82)',
  teal: '#2ec9c0',
  tealLight: '#7de0d8',
  tealGlow: 'rgba(46, 201, 192, 0.35)',
  gold: '#eac63b',
  goldMuted: 'rgba(234, 198, 59, 0.55)',
  silver: '#c0c7d4',
  ember: '#ec8a3f',
  red: '#e6425a',
  textPrimary: '#eef2fb',
  textSecondary: '#a9b4c9',
  textMuted: '#6c7690',
  border: 'rgba(70, 150, 150, 0.18)',
  borderStrong: 'rgba(60, 190, 180, 0.35)',
  navigationActive: '#22d3ee',
};

const fonts = {
  heading: '"Rajdhani", "Segoe UI", system-ui, sans-serif',
  body: '"Inter Variable", "Segoe UI", system-ui, -apple-system, sans-serif',
  // The system's own, so code in guides loads no font from anywhere.
  mono: 'ui-monospace, "Cascadia Mono", Menlo, Consolas, "Liberation Mono", monospace',
};

// MUI spacing units (1 = 8px). Responsive objects can be passed straight to sx.
const layout = {
  maxWidth: 1400,
  headerHeight: 56,
  headerShadowOffset: 8,
  gutter: { xs: 2, sm: 3 },
  pageY: { xs: 5, md: 8 },
  sectionGap: { xs: 4, md: 6 },
  // The height of a button, in spacing units. Smaller than a 44px touch target, by choice.
  buttonHeight: 4.5,
  // Where a rail that stays on screen rests: this fraction of the screen down, but at least this
  // many spacing units, to clear the header.
  railTop: 0.18,
  railMinTop: 10,
  // Keeps lines of running text, such as a news article, short enough to read comfortably.
  readingWidth: '85ch',
  // The art behind most pages stays faint, so it tints the page without competing with content.
  backdropOpacity: 0.3,
  // Pushes the art down so the tower's spire clears the header.
  backdropOffset: '10dvh',
};

// Strings, because sx multiplies a numeric borderRadius by shape.borderRadius.
const radius = {
  sm: '3px',
  md: '6px',
  lg: '10px',
};

const shadows = {
  panel: '0 8px 24px rgba(0, 0, 0, 0.35)',
  glowSm: `0 0 10px ${colors.tealGlow}`,
  glowMd: `0 0 22px ${colors.tealGlow}`,
  textGlow: '0 0 16px rgba(46, 201, 192, 0.45)',
  textGlowGold: '0 0 18px rgba(234, 198, 59, 0.18)',
  header: '0 1px rgba(46, 190, 182, 0.08), 0 8px 24px rgba(0, 0, 0, 0.35)',
  // Keeps text legible where it overlaps artwork.
  textOnArt: '0 2px 12px rgba(5, 7, 13, 0.9)',
};

const gradients = {
  page: [
    'radial-gradient(1200px 600px at 15% -10%, rgba(46, 201, 192, 0.12), transparent 60%)',
    'radial-gradient(900px 500px at 100% 0%, rgba(46, 201, 192, 0.08), transparent 55%)',
  ].join(', '),
  header: 'linear-gradient(180deg, rgba(8, 12, 22, 0.97), rgba(6, 9, 16, 0.95))',
  footer: 'linear-gradient(180deg, rgba(6, 9, 16, 0), rgba(6, 10, 20, 0.9))',
  // A soft shadow along the bottom of a tab row, clear toward the top.
  tabs: 'linear-gradient(0deg, rgba(0, 0, 0, 0.35), transparent)',
  accentBar: `linear-gradient(90deg, ${colors.teal}, ${colors.red})`,
  // Mask that fades the page backdrop in at the top and out toward the bottom.
  backdropMask: 'linear-gradient(180deg, transparent, black 20%, black 45%, transparent)',
  // Behind eternal portraits, which are cutouts with transparent backgrounds.
  portrait: [
    'radial-gradient(90% 60% at 50% 30%, rgba(46, 201, 192, 0.18), transparent 70%)',
    `linear-gradient(180deg, ${colors.panelElevated}, ${colors.background})`,
  ].join(', '),
  // Behind text laid over key art. It fades out before every edge, so it never shows as a box.
  spotlightScrim: 'radial-gradient(closest-side, rgba(5, 7, 13, 0.8) 45%, transparent)',
  // Fades the home page's banner into the page: down into the text on phones, and in from the left,
  // toward the text beside it, on wider screens.
  heroBannerMask: {
    xs: 'linear-gradient(180deg, black 50%, transparent)',
    md: 'linear-gradient(90deg, transparent, black 60%)',
  },
};

// Each eternal's main and accent color, from the HUD colors the Arkheron API gives it, and
// optionally how strong its card gradient is (1 if left out). Keyed by slug.
const eternalColors = {
  dahla: ['#4b3acd', '#d94c88'],
  edani: ['#bbb2cc', '#9b5cf5'],
  grimwold: ['#a8e0f6', '#0e80c9'],
  hollow: ['#2b8b76', '#90edef'],
  irenna: ['#477fc4', '#b4ddf9'],
  karriv: ['#d44614', '#ee992a', 0.7],
  leodin: ['#7e6b31', '#f5e06b'],
  penelope: ['#c6c4d0', '#5b78ff'],
  ravah: ['#20393d', '#e2a232'],
  rynshi: ['#866aee', '#8e375a'],
  shasur: ['#cf8d0f', '#df2a33'],
  tsubo: ['#439f95', '#fa015c'],
  vaton: ['#aea4a4', '#e25252', 1.1],
};

// The glow behind each monster's art, taken from it. Keyed by the art's file name.
const monsterColors = {
  Remnants: '#e6425a',
  Oracle: '#4aa3c0',
  Scorcher: '#ee6a1f',
  Reaver: '#2a9d8a',
  Destroyer: '#7a4fc0',
};

// Marks what an item or ability gains at each level past the first.
const levelColors = {
  2: colors.gold,
  3: colors.ember,
};

// Durations are in ms. Entrances ease out sharply, so things arrive fast and settle gently.
const motion = {
  easing: {
    enter: 'cubic-bezier(0.16, 1, 0.3, 1)',
  },
  duration: {
    short: 400,
    enter: 650,
    long: 1600,
  },
  // Between siblings that enter one after another.
  stagger: 80,
  // These animate translate and scale rather than transform, so they don't override an
  // element's own transform. Most set only a first frame, so they end on the element's own styles.
  keyframes: {
    rise: keyframes`from { opacity: 0; translate: 0 16px; filter: blur(4px); }`,
    fade: keyframes`from { opacity: 0; }`,
    // Comes into focus.
    focus: keyframes`from { opacity: 0; filter: blur(8px); }`,
    // From the side --slide-from gives: a length, negative for the left.
    slide: keyframes`from { opacity: 0; translate: var(--slide-from) 0; }`,
    // Grows down from a top transform origin.
    draw: keyframes`from { scale: 1 0; }`,
    // Drops into place from just above, like a menu opening under its button.
    drop: keyframes`from { opacity: 0; translate: 0 -8px; }`,
    // Spreads out and fades away, to acknowledge a choice.
    ping: keyframes`from { opacity: 1; } to { opacity: 0; scale: 1.3; }`,
    // A wash of glow that fades, to point at something.
    highlight: keyframes`from { background-color: ${colors.tealGlow}; }`,
  },
};

export const tokens = {
  colors,
  fonts,
  layout,
  radius,
  shadows,
  gradients,
  eternalColors,
  monsterColors,
  levelColors,
  motion,
};

// MUI's own button padding in px, as [vertical, horizontal], which the theme's buttons trim.
const buttonPadding = {
  small: { text: [4, 5], outlined: [3, 9], contained: [4, 10] },
  medium: { text: [6, 8], outlined: [5, 15], contained: [6, 16] },
  large: { text: [8, 11], outlined: [7, 21], contained: [8, 22] },
};
const buttonPaddingTrim = 4;

const heading = { fontFamily: fonts.heading, fontWeight: 700, letterSpacing: '0.03em' };

const baseTheme = createTheme({
  tokens,
  palette: {
    mode: 'dark',
    primary: { main: colors.teal, light: colors.tealLight, contrastText: colors.background },
    secondary: { main: colors.gold, contrastText: colors.background },
    warning: { main: colors.ember, contrastText: colors.background },
    error: { main: colors.red },
    info: { main: colors.silver, contrastText: colors.background },
    background: { default: colors.background, paper: colors.surface },
    text: {
      primary: colors.textPrimary,
      secondary: colors.textSecondary,
      muted: colors.textMuted,
    },
    divider: colors.border,
  },
  typography: {
    fontFamily: fonts.body,
    h1: { ...heading, fontSize: '2.25rem' },
    h2: { ...heading, fontSize: '1.75rem' },
    h3: { ...heading, fontSize: '1.5rem' },
    h4: { ...heading, fontSize: '1.25rem' },
    h5: { ...heading, fontSize: '1.125rem' },
    h6: { ...heading, fontSize: '1rem' },
    // The home page's headline, a step above h1. responsiveFontSizes needs a unitless line height.
    display: { ...heading, fontSize: '3.5rem', lineHeight: 1.05, textTransform: 'uppercase' },
    overline: { fontWeight: 600, letterSpacing: '0.15em', lineHeight: 1.5 },
    button: { fontWeight: 600, textTransform: 'none' },
    // The header's links.
    nav: { ...heading, fontSize: '1.125rem', fontWeight: 600, letterSpacing: '0.06em' },
    // The wordmark in the header and footer.
    brand: {
      fontFamily: fonts.heading,
      fontSize: '1.375rem',
      fontWeight: 700,
      letterSpacing: '0.14em',
      lineHeight: 1,
      textShadow: shadows.textGlow,
    },
  },
  shape: { borderRadius: 6 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        // Always shows the scrollbar so navigating doesn't shift the layout. MUI's scroll lock
        // recognizes this and locks html instead of body; scrollbar-gutter makes Chrome shift.
        'html': {
          overflowY: 'scroll',
        },
        'body': {
          backgroundImage: gradients.page,
          backgroundAttachment: 'fixed',
          minHeight: '100dvh',
          WebkitTapHighlightColor: 'transparent',
        },
        '#root': {
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
        },
        // For people who ask their system for less motion, every animation and transition plays
        // in an instant. Each still ends on its last frame, so nothing is left hidden.
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': {
            animationDelay: '0s !important',
            animationDuration: '1ms !important',
            animationIterationCount: '1 !important',
            transitionDelay: '0s !important',
            transitionDuration: '1ms !important',
          },
        },
      },
    },
    MuiContainer: {
      defaultProps: { maxWidth: false },
      styleOverrides: {
        // Site-wide content width and gutters, kept clear of phone notches.
        root: ({ theme }) => ({
          maxWidth: layout.maxWidth,
          paddingLeft: `max(${theme.spacing(layout.gutter.xs)}, env(safe-area-inset-left))`,
          paddingRight: `max(${theme.spacing(layout.gutter.xs)}, env(safe-area-inset-right))`,
          [theme.breakpoints.up('sm')]: {
            paddingLeft: `max(${theme.spacing(layout.gutter.sm)}, env(safe-area-inset-left))`,
            paddingRight: `max(${theme.spacing(layout.gutter.sm)}, env(safe-area-inset-right))`,
          },
        }),
      },
    },
    // Stop dark mode from tinting Paper by elevation.
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
    // Overlines label sections and cards, so they sit a step back from the text they head.
    MuiTypography: {
      styleOverrides: {
        overline: ({ theme }) => ({ color: theme.palette.text.secondary }),
      },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: 'transparent' },
    },
    // Fields are 4px less tall top and bottom than MUI's default. Small ones (the search box)
    // keep their own sizing.
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ ownerState, theme }) => (
          ownerState.multiline && ownerState.size !== 'small'
            ? {
                paddingTop: `calc(16.5px - ${theme.spacing(0.5)})`,
                paddingBottom: `calc(16.5px - ${theme.spacing(0.5)})`,
              }
            : {}
        ),
        input: ({ ownerState, theme }) => (
          ownerState.multiline || ownerState.size === 'small'
            ? {}
            : {
                paddingTop: `calc(16.5px - ${theme.spacing(0.5)})`,
                paddingBottom: `calc(16.5px - ${theme.spacing(0.5)})`,
              }
        ),
      },
    },
    // Follows the shorter field: a label resting inside it moves up the same 4px.
    MuiInputLabel: {
      styleOverrides: {
        root: ({ ownerState, theme }) => (
          ownerState.variant === 'outlined' && !ownerState.shrink && ownerState.size !== 'small'
            ? { transform: `translate(14px, calc(16px - ${theme.spacing(0.5)})) scale(1)` }
            : {}
        ),
      },
    },
    MuiAutocomplete: {
      styleOverrides: {
        inputRoot: ({ ownerState, theme }) => (
          ownerState.size === 'small'
            ? {}
            : {
                paddingTop: `calc(9px - ${theme.spacing(0.5)})`,
                paddingBottom: `calc(9px - ${theme.spacing(0.5)})`,
              }
        ),
      },
    },
    // MUI's padding for each size and variant, less buttonPaddingTrim on every side.
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: ({ ownerState, theme }) => {
          const [vertical, horizontal] = buttonPadding[ownerState.size][ownerState.variant];
          return {
            minHeight: theme.spacing(layout.buttonHeight),
            padding: `${Math.max(0, vertical - buttonPaddingTrim)}px ${Math.max(0, horizontal - buttonPaddingTrim)}px`,
          };
        },
      },
    },
    // variant="label" is a small, flat tag in gold, such as a build's tag.
    MuiChip: {
      variants: [
        {
          props: { variant: 'label' },
          style: ({ theme }) => ({
            ...theme.typography.overline,
            height: 'auto',
            paddingTop: theme.spacing(0.25),
            paddingBottom: theme.spacing(0.25),
            borderRadius: radius.sm,
            backgroundColor: theme.palette.background.default,
            border: `1px solid ${theme.palette.divider}`,
            color: theme.palette.secondary.main,
          }),
        },
      ],
    },
    // Tooltips are small panels like cards, never wider than the screen less its gutters.
    MuiTooltip: {
      styleOverrides: {
        tooltip: ({ theme }) => ({
          ...theme.typography.body2,
          maxWidth: `min(${theme.spacing(45)}, calc(100vw - ${theme.spacing(4)}))`,
          padding: theme.spacing(1.5),
          backgroundColor: theme.palette.background.paper,
          color: theme.palette.text.primary,
          border: `1px solid ${theme.palette.divider}`,
          borderRadius: theme.shape.borderRadius,
          boxShadow: theme.tokens.shadows.panel,
        }),
        arrow: ({ theme }) => ({
          'color': theme.palette.background.paper,
          '&::before': {
            border: `1px solid ${theme.palette.divider}`,
          },
        }),
      },
    },
    MuiLink: {
      defaultProps: { underline: 'hover' },
    },
    // Stars are gold like the site's other highlights, not MUI's amber.
    MuiRating: {
      styleOverrides: {
        iconFilled: { color: colors.gold },
        iconHover: { color: colors.goldMuted },
        iconEmpty: { color: colors.textMuted },
      },
    },
  },
});

// MUI's own list of variants to scale, plus display.
export const theme = responsiveFontSizes(baseTheme, {
  variants: [
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'subtitle1', 'subtitle2', 'body1', 'body2', 'caption',
    'button', 'overline', 'display',
  ],
});
