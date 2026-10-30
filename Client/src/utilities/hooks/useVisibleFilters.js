import { useState } from 'react';

const maxVisibleFilters = 3;

// Active filters take the visible slots first, then the rest fill in. Order is kept. The choice is
// held while the extras are open, so a filter being set doesn't move under the user.
export function useVisibleFilters(filters) {
  const [held, setHeld] = useState(null);
  const isOpen = held !== null;
  const shown = held ?? new Set(
    [...filters]
      .sort((a, b) => Number(Boolean(b.props.isActive)) - Number(Boolean(a.props.isActive)))
      .slice(0, maxVisibleFilters)
      .map((child) => child.key),
  );

  function toggle() {
    setHeld(isOpen ? null : shown);
  }

  return {
    visible: filters.filter((child) => shown.has(child.key)),
    hidden: filters.filter((child) => !shown.has(child.key)),
    isOpen,
    toggle,
  };
}
