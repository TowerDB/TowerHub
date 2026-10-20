import { useState } from 'react';

export function usePagination(count, pageSize, resetKey) {
  const [state, setState] = useState({ page: 1, resetKey });
  const pageCount = Math.ceil(count / pageSize);

  // Reset during render rather than in an effect, so the old page is never drawn.
  if (!Object.is(state.resetKey, resetKey)) {
    setState({ page: 1, resetKey });
  }

  // The results can shrink under the current page, as when they reload.
  const page = Math.min(state.page, Math.max(pageCount, 1));

  function setPage(nextPage) {
    setState({ page: nextPage, resetKey });
  }

  return { page, pageCount, setPage };
}
