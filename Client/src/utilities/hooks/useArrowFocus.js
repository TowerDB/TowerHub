import { useRef, useState } from 'react';

// Moves focus along a row of count items with Left, Right, Home and End, wrapping at the ends.
// Only the last focused item is in the Tab order, so Tab enters and leaves the row in one step.
// Spread getItemProps(index) on each item and call handleKeyDown from its onKeyDown.
export function useArrowFocus(count) {
  const itemRefs = useRef([]);
  const [focusIndex, setFocusIndex] = useState(0);

  function focus(index) {
    itemRefs.current[index]?.focus();
  }

  function handleKeyDown(event, index) {
    const last = count - 1;
    const targets = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const next = targets[event.key];

    if (next !== undefined) {
      event.preventDefault();
      focus(next);
    }
  }

  function getItemProps(index) {
    return {
      ref: (element) => {
        itemRefs.current[index] = element;
      },
      tabIndex: index === focusIndex ? 0 : -1,
      onFocus: () => setFocusIndex(index),
    };
  }

  return { getItemProps, handleKeyDown, focus };
}
