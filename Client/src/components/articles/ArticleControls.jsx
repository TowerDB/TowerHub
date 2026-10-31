import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { Box, Button } from '@mui/material';
import { useState } from 'react';
import { ConfirmDialog } from '../dialogs/ConfirmDialog';
import { useTheme } from '../../utilities/hooks/useTheme';

// Edit and Delete for a guide or news article, asking before it deletes. `onDelete` deletes it
// and leaves the page; when it throws, the article stays. Leave out `onEdit` or `onDelete` for no
// such button.
export function ArticleControls({ title, noun, onEdit, onDelete }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  async function confirmDelete() {
    setIsDeleting(true);
    try {
      await onDelete();
    }
    catch {
      setIsDeleting(false);
      setIsConfirmingDelete(false);
    }
  }

  return (
    <Box sx={styles.root}>
      {
        onEdit && (
          <Button onClick={onEdit} startIcon={<EditIcon />} sx={styles.button}>
            Edit
          </Button>
        )
      }
      {
        onDelete && (
          <Button
            color="error"
            startIcon={<DeleteIcon />}
            onClick={() => setIsConfirmingDelete(true)}
            sx={styles.button}
          >
            Delete
          </Button>
        )
      }
      <ConfirmDialog
        open={isConfirmingDelete}
        title={`Delete ${noun}`}
        message={`Delete "${title}"? This can't be undone.`}
        isLoading={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setIsConfirmingDelete(false)}
      />
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      gap: 1,
    },
    button: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
  };
}
