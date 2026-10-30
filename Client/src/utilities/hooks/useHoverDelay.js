import { useEffect, useRef, useState } from 'react';

// Which of several targets, such as the header's menus, the pointer rests on, by key. Only one is
// active at a time. Nothing activates until the pointer rests for openDelay, so passing over a
// target doesn't open it, but while one is active another takes over at once. Leaving waits
// closeDelay, so the pointer can cross the gap between a button and its menu. open and close skip
// the wait, for the keyboard and clicks.
export function useHoverDelay(openDelay = 150, closeDelay = 250) {
  const [active, setActive] = useState(null);
  const timeout = useRef(null);

  useEffect(() => {
    return () => clearTimeout(timeout.current);
  }, []);

  function schedule(key, delay) {
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setActive(key), delay);
  }

  function enter(key) {
    if (active === null) {
      schedule(key, openDelay);
    }
    else {
      open(key);
    }
  }

  function leave() {
    schedule(null, closeDelay);
  }

  function open(key) {
    clearTimeout(timeout.current);
    setActive(key);
  }

  function close() {
    open(null);
  }

  return { active, enter, leave, open, close };
}
