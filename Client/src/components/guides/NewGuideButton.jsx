import AddIcon from '@mui/icons-material/Add';
import { Box, Button, Tooltip } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';

// The username is the guide's byline, so a writer without one can't start a guide yet.
export function NewGuideButton() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user } = useCurrentUser();
  const canStart = Boolean(user?.username);

  return (
    <Tooltip title={canStart ? '' : 'You must set a username before you can write a guide.'} placement="top" arrow>
      <Box component="span" tabIndex={canStart ? undefined : 0} sx={styles.root}>
        <Button
          component={RouterLink}
          to="/guides/new"
          variant="contained"
          startIcon={<AddIcon />}
          disabled={!canStart}
          sx={styles.button}
        >
          New guide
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
      minHeight: theme.spacing(5.5),
    },
  };
}
