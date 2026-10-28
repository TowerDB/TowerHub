import { useContext } from 'react';
import { ToastContext } from '../context/toastContext';

// Returns showToast(message, severity = 'error'), which queues a toast.
export function useToast() {
  const showToast = useContext(ToastContext);
  if (!showToast) {
    throw new Error('useToast must be used inside a ToastProvider.');
  }

  return showToast;
}
