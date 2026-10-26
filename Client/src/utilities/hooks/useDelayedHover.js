import { useCallback, useEffect, useRef } from 'react';

const openDelay = 150;
const closeDelay = 300;

// The short open delay avoids flashes; the longer close delay lets the pointer reach the panel.
export function useDelayedHover(onOpen, onClose) {
  const openTimer = useRef(null);
  const closeTimer = useRef(null);

  const clear = useCallback(() => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
    openTimer.current = null;
    closeTimer.current = null;
  }, []);

  const cancelClose = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }, []);

  const enter = useCallback((key, anchor) => {
    clear();
    openTimer.current = window.setTimeout(() => onOpen(key, anchor), openDelay);
  }, [clear, onOpen]);

  const leave = useCallback(() => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
    openTimer.current = null;
    closeTimer.current = window.setTimeout(onClose, closeDelay);
  }, [onClose]);

  useEffect(() => clear, [clear]);

  return { clear, cancelClose, enter, leave };
}
