import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

// Asks before something that can't be undone, in red unless `confirmColor` says otherwise. While
// isLoading, both buttons are disabled. Children, such as options for the action, go under the
// message.
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  confirmColor = 'error',
  isLoading = false,
  onConfirm,
  onCancel,
  children,
}) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Dialog open={open} onClose={isLoading ? undefined : onCancel}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText>{message}</DialogContentText>
        {children}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={isLoading} sx={styles.button}>Cancel</Button>
        <Button
          onClick={onConfirm}
          variant="contained"
          color={confirmColor}
          loading={isLoading}
          sx={styles.button}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function getStyles(theme) {
  return {
    button: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
  };
}
