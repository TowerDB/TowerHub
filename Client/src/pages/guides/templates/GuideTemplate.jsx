import { Stack } from '@mui/material';

// A guide's body as one input per `GuideSection`, which must be direct children, as
// `getSectionTitles` reads their props.
export function GuideTemplate({ children }) {
  const styles = getStyles();

  return <Stack sx={styles.root}>{children}</Stack>;
}

function getStyles() {
  return {
    root: {
      gap: 3,
    },
  };
}
