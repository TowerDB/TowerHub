import { Box } from '@mui/material';
import ornamentImage from '../../assets/ui/horizontal-ornament.webp';
import { useTheme } from '../../utilities/hooks/useTheme';

// A <---> in a guide: a centred ornament that stands in for a rule.
export function MarkdownOrnament() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return <Box component="img" src={ornamentImage} alt="" sx={styles.root} />;
}

function getStyles(theme) {
  return {
    root: {
      display: 'block',
      width: '100%',
      maxWidth: theme.spacing(60),
      height: 'auto',
      mx: 'auto',
      my: 3,
    },
  };
}
