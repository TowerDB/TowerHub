import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { Box, Button } from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ConfirmDialog } from '../../components/dialogs/ConfirmDialog';
import { api } from '../../utilities/api/api';
import { useTheme } from '../../utilities/hooks/useTheme';

export function GuideControls({ id, title, onEdit }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const navigate = useNavigate();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  async function confirmDelete() {
    setIsDeleting(true);
    try {
      await api.guides.remove(id);
      navigate('/guides');
    }
    catch {
      setIsDeleting(false);
      setIsConfirmingDelete(false);
    }
  }

  return (
    <Box sx={styles.root}>
      <Button onClick={onEdit} startIcon={<EditIcon />} sx={styles.button}>
        Edit
      </Button>
      <Button
        color="error"
        startIcon={<DeleteIcon />}
        onClick={() => setIsConfirmingDelete(true)}
        sx={styles.button}
      >
        Delete
      </Button>
      <ConfirmDialog
        open={isConfirmingDelete}
        title="Delete guide"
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
