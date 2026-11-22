import { Box, Typography } from '@mui/material';
import { MarkdownList } from '../../components/markdown/MarkdownList';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';

// The first three are what the API enforces (ClipsController); the rest are for admins to judge
// from reports.
const rules = [
  'One clip per user, per week.',
  'A clip can only be submitted once.',
  'YouTube, Twitch, or Medal.tv only.',
  'Clips must be 60 seconds or less.',
  'Clips must include Arkheron gameplay. Off-topic clips will be removed and may result in a ban.',
  'Nothing hateful, explicit or harassing. Admins reserve the right to remove clips for any reason at any time.',
];

export function ClipRules() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box component="section" aria-labelledby="rules-heading" sx={styles.root}>
      <Typography variant="h2" id="rules-heading" sx={styles.heading}>Rules</Typography>
      <MarkdownList>
        {rules.map((rule) => <li key={rule}>{rule}</li>)}
      </MarkdownList>
      <Typography variant="body2" sx={styles.note}>
        Weeks end at midnight UTC at the end of Sunday.
      </Typography>
    </Box>
  );
}

function getStyles(theme) {
  const { colors, radius } = theme.tokens;

  return {
    root: {
      'display': 'flex',
      'flexDirection': 'column',
      'gap': 1.5,
      'p': { xs: 2, sm: 3 },
      'bgcolor': colors.panel,
      'border': `1px solid ${colors.border}`,
      'borderRadius': radius.lg,
      // The gap spaces the list, so its own margin would double it.
      '& > ul': {
        my: 0,
      },
      ...entrance(theme, 1),
    },
    heading: {
      color: theme.palette.primary.main,
    },
    note: {
      color: theme.palette.text.secondary,
      fontStyle: 'italic',
    },
  };
}
