import { useTheme as useMuiTheme } from '@mui/material/styles';

// MUI's theme plus Tower's design tokens on `theme.tokens`. Use this instead of MUI's useTheme.
export default function useTheme() {
  return useMuiTheme();
}
