import { Divider } from '@mui/material';

export function MarkdownRule() {
  const styles = getStyles();

  return <Divider sx={styles.root} />;
}

function getStyles() {
  return {
    root: {
      my: 4,
    },
  };
}
