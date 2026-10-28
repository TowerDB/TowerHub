import { Box, Button, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { maxCommentLength } from '../../utilities/content/comments';
import { useTheme } from '../../utilities/hooks/useTheme';

export function CommentForm({ label, submitLabel, initialBody = '', onSubmit, onCancel, sx }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [body, setBody] = useState(initialBody);
  const [isSaving, setIsSaving] = useState(false);
  const trimmed = body.trim();

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);

    try {
      await onSubmit(trimmed);
      setBody('');
    }
    catch {
      // The failure is already shown.
    }

    setIsSaving(false);
  }

  return (
    <Box component="form" onSubmit={handleSubmit} sx={[styles.root, sx]}>
      <TextField
        label={label}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        multiline
        minRows={2}
        fullWidth
        slotProps={{ htmlInput: { maxLength: maxCommentLength } }}
      />
      <Box sx={styles.actions}>
        <Typography variant="caption" sx={styles.counter}>
          {body.length}/{maxCommentLength}
        </Typography>
        {
          onCancel && (
            <Button onClick={onCancel} disabled={isSaving} sx={styles.button}>Cancel</Button>
          )
        }
        <Button
          type="submit"
          variant="contained"
          disabled={!trimmed || trimmed === initialBody || isSaving}
          sx={styles.button}
        >
          {submitLabel}
        </Button>
      </Box>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1.5,
    },
    actions: {
      display: 'flex',
      justifyContent: 'flex-end',
      gap: 1,
    },
    // Takes the row's free space, which pushes the buttons to the right.
    counter: {
      flex: 1,
      color: theme.palette.text.muted,
    },
    button: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
  };
}
