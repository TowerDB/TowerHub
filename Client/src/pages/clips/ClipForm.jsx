import { Box, Button, TextField } from '@mui/material';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/dialogs/ConfirmDialog';
import { api } from '../../utilities/api/api';
import { clipTitleLength, parseClipLink } from '../../utilities/content/clips';
import { useToast } from '../../utilities/hooks/useToast';

// The user's clip for this week: a title and a link. The confirmation says saving replaces a clip
// they've already submitted this week, without the form having to look for one.
export function ClipForm({ onSaved, onCancel }) {
  const styles = getStyles();
  const showToast = useToast();
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const isTitleShort = title.trim().length < clipTitleLength.min;
  const isLinkInvalid = link.trim() !== '' && !parseClipLink(link);
  const canSave = !isTitleShort && link.trim() !== '' && !isLinkInvalid;
  const rules = 'By clicking "Submit", you confirm that you have read and agree to the rules.';

  // Asks first, so no clip goes in without the rules being accepted. A form can be submitted
  // from a field with Enter, so this checks too.
  function handleSubmit(event) {
    event.preventDefault();
    if (canSave) {
      setIsConfirming(true);
    }
  }

  async function confirmSubmit() {
    setIsSaving(true);
    try {
      await api.clips.submit({ title: title.trim(), link: link.trim() });
      showToast('Clip submitted', 'success');
      onSaved();
    }
    catch {
      // The failure is already shown, and the form stays to try another link.
      setIsSaving(false);
      setIsConfirming(false);
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate sx={styles.root}>
      <TextField
        label="Title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        error={title !== '' && isTitleShort}
        helperText={
          title !== '' && isTitleShort
            ? `A title is ${clipTitleLength.min} to ${clipTitleLength.max} characters.`
            : `${title.length}/${clipTitleLength.max}`
        }
        autoFocus
        slotProps={{ htmlInput: { maxLength: clipTitleLength.max } }}
      />
      <TextField
        label="Link"
        type="url"
        value={link}
        onChange={(event) => setLink(event.target.value)}
        error={isLinkInvalid}
        helperText={isLinkInvalid ? 'Invalid link' : ' '}
        placeholder="A YouTube, Twitch or Medal link"
        slotProps={{ htmlInput: { autoComplete: 'off', autoCapitalize: 'none', spellCheck: false } }}
      />
      <Box sx={styles.actions}>
        <Button onClick={onCancel} disabled={isSaving}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={!canSave || isSaving}>
          Submit
        </Button>
      </Box>
      <ConfirmDialog
        open={isConfirming}
        title="Confirm submission"
        message={`If you've already submitted a clip this week, this replaces it. ${rules}`}
        confirmLabel="Submit"
        confirmColor="primary"
        isLoading={isSaving}
        onConfirm={confirmSubmit}
        onCancel={() => setIsConfirming(false)}
      />
    </Box>
  );
}

function getStyles() {
  return {
    // The top padding keeps the first label's notch clear of anything above it.
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 3,
      pt: 1,
    },
    actions: {
      display: 'flex',
      justifyContent: 'flex-end',
      gap: 1,
    },
  };
}
