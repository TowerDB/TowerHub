import { Alert, Snackbar } from '@mui/material';
import { useCallback, useEffect, useRef, useState } from 'react';
import { setErrorHandler } from '../../utilities/api/api';
import { ToastContext } from '../../utilities/context/toastContext';
import { useTheme } from '../../utilities/hooks/useTheme';

// Shows toasts one at a time, oldest first. Components queue them with useToast.
export function ToastProvider({ children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [toasts, setToasts] = useState([]);
  const [isClosing, setIsClosing] = useState(false);
  const lastKey = useRef(0);
  const toast = toasts[0];

  const showToast = useCallback((message, severity = 'error') => {
    lastKey.current += 1;
    const key = lastKey.current;
    setToasts((current) => [...current, { key, message, severity }]);
  }, []);

  useEffect(() => {
    setErrorHandler(showToast);
    return () => setErrorHandler(null);
  }, [showToast]);

  function handleClose(event, reason) {
    // A click elsewhere on the page shouldn't dismiss it unread.
    if (reason !== 'clickaway') {
      setIsClosing(true);
    }
  }

  // Once the close animation ends, the next toast in the queue opens.
  function handleExited() {
    setToasts((current) => current.slice(1));
    setIsClosing(false);
  }

  return (
    <ToastContext value={showToast}>
      {children}
      {toast && (
        <Snackbar
          key={toast.key}
          open={!isClosing}
          autoHideDuration={6000}
          onClose={handleClose}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          slotProps={{ transition: { onExited: handleExited } }}
          sx={styles.snackbar}
        >
          <Alert
            severity={toast.severity}
            onClose={handleClose}
            slotProps={{ closeButton: { sx: styles.closeButton } }}
            sx={styles.alert}
          >
            {toast.message}
          </Alert>
        </Snackbar>
      )}
    </ToastContext>
  );
}

function getStyles(theme) {
  return {
    // Pinned to the bottom right, clear of the home indicator and of a notch in landscape. Phones
    // stretch it across the bottom; a phone in portrait has no side insets.
    snackbar: {
      bottom: `calc(${theme.spacing(1)} + env(safe-area-inset-bottom))`,
      [theme.breakpoints.up('sm')]: {
        bottom: `calc(${theme.spacing(3)} + env(safe-area-inset-bottom))`,
        right: `calc(${theme.spacing(3)} + env(safe-area-inset-right))`,
      },
    },
    alert: {
      width: '100%',
      alignItems: 'center',
      boxShadow: theme.tokens.shadows.panel,
    },
    closeButton: {
      minWidth: theme.spacing(5.5),
      minHeight: theme.spacing(5.5),
    },
  };
}
