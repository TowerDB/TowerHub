import { Box, Button, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';

// Must match SetUsernameRequest.Pattern on the server.
const usernamePattern = /^[A-Za-z0-9_-]{3,20}$/;

export function UsernameForm() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { saveUsername } = useCurrentUser();
  const [username, setUsername] = useState('');
  const [takenUsername, setTakenUsername] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const isValid = usernamePattern.test(username);
  const isTaken = takenUsername?.toLowerCase() === username.toLowerCase();

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);

    try {
      if (!await saveUsername(username)) {
        setTakenUsername(username);
      }
    }
    catch {
      // The failure is already shown.
    }

    setIsSaving(false);
  }

  return (
    <Box component="form" onSubmit={handleSubmit} sx={styles.root}>
      <Typography variant="body2" color="text.secondary">
        Create a username to gain full feature access.
      </Typography>
      <Box sx={styles.fields}>
        <TextField
          label="Username"
          value={username}
          onChange={(event) => setUsername(event.target.value.trim())}
          error={isTaken || (username !== '' && !isValid)}
          helperText={isTaken ? 'That username is taken.' : 'Once set, your username cannot be changed!'}
          slotProps={{ htmlInput: { maxLength: 20, autoComplete: 'off', autoCapitalize: 'none', spellCheck: false } }}
        />
        <Button type="submit" variant="contained" disabled={!isValid || isTaken || isSaving} sx={styles.save}>
          Save
        </Button>
      </Box>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      flex: 1,
      minWidth: 0,
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
    },
    fields: {
      display: 'flex',
      flexDirection: { xs: 'column', sm: 'row' },
      alignItems: { sm: 'flex-start' },
      gap: 1,
    },
    save: {
      minHeight: theme.spacing(7),
    },
  };
}
