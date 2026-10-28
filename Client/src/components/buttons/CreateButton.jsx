import AddIcon from '@mui/icons-material/Add';
import { Box, Button, Tooltip } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';

// `usernameHint` finishes "You must set a username before you can ...". Leave it out when what
// the button starts needs no username.
export function CreateButton({ to, label, usernameHint }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user } = useCurrentUser();
  const canStart = !usernameHint || Boolean(user?.username);

  return (
    <Tooltip title={canStart ? '' : `You must set a username before you can ${usernameHint}.`} placement="top" arrow>
      <Box component="span" tabIndex={canStart ? undefined : 0} sx={styles.root}>
        <Button
          component={RouterLink}
          to={to}
          variant="contained"
          startIcon={<AddIcon />}
          disabled={!canStart}
          sx={styles.button}
        >
          {label}
        </Button>
      </Box>
    </Tooltip>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'inline-flex',
    },
    button: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
  };
}
