import { Box } from '@mui/material';
import ruleImage from '../../assets/ui/divider.webp';
import { useTheme } from '../../utilities/hooks/useTheme';

export function MarkdownRule() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return <Box component="img" src={ruleImage} alt="" sx={styles.root} />;
}

function getStyles(theme) {
  return {
    root: {
      display: 'block',
      width: '100%',
      height: theme.spacing(1),
      objectFit: 'fill',
    },
  };
}
