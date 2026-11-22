import BlockIcon from '@mui/icons-material/Block';
import { Button, Checkbox, FormControlLabel, FormGroup } from '@mui/material';
import { useState } from 'react';
import { api } from '../../utilities/api/api';
import { useToast } from '../../utilities/hooks/useToast';
import { ConfirmDialog } from '../dialogs/ConfirmDialog';

const keepEverything = { deleteCommentsAndRatings: false, deleteGuidesAndBuilds: false };

// For an admin on someone's page. It asks first, and deletes nothing that isn't checked. `onBanned`
// gets the user as they are now.
export function BanButton({ user, onBanned }) {
  const styles = getStyles();
  const showToast = useToast();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isBanning, setIsBanning] = useState(false);
  const [deletions, setDeletions] = useState(keepEverything);

  function startConfirming() {
    setDeletions(keepEverything);
    setIsConfirming(true);
  }

  function toggle(event) {
    const { name, checked } = event.target;
    setDeletions((current) => ({ ...current, [name]: checked }));
  }

  async function confirmBan() {
    setIsBanning(true);
    try {
      await api.users.ban(user.id, deletions);
      showToast(`${user.username} is banned.`, 'success');
      onBanned({ ...user, isBanned: true, canBan: false });
    }
    catch {
      setIsBanning(false);
      setIsConfirming(false);
    }
  }

  return (
    <>
      <Button variant="outlined" color="error" startIcon={<BlockIcon />} onClick={startConfirming}>
        Ban user
      </Button>
      <ConfirmDialog
        open={isConfirming}
        title={`Ban ${user.username}`}
        message="They won't be able to publish, edit, comment or rate. Anything deleted can't be restored, and deleted comments take their replies with them."
        confirmLabel="Ban"
        isLoading={isBanning}
        onConfirm={confirmBan}
        onCancel={() => setIsConfirming(false)}
      >
        <FormGroup sx={styles.options}>
          <FormControlLabel
            label="Delete their comments and ratings"
            control={(
              <Checkbox
                name="deleteCommentsAndRatings"
                checked={deletions.deleteCommentsAndRatings}
                onChange={toggle}
                disabled={isBanning}
                sx={styles.checkbox}
              />
            )}
          />
          <FormControlLabel
            label="Delete their guides, builds and clips"
            control={(
              <Checkbox
                name="deleteGuidesAndBuilds"
                checked={deletions.deleteGuidesAndBuilds}
                onChange={toggle}
                disabled={isBanning}
                sx={styles.checkbox}
              />
            )}
          />
        </FormGroup>
      </ConfirmDialog>
    </>
  );
}

function getStyles() {
  return {
    options: {
      mt: 1,
    },
    // MUI's padding leaves the box just short of a 44px touch target.
    checkbox: {
      p: 1.25,
    },
  };
}
