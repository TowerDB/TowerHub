import { useSearchParams } from 'react-router';

// The sort the address asks for with ?sort=, and a function that chooses another. The first
// option is the default, which the address leaves out and which stands in for a sort the list
// doesn't offer.
export function useSortParam(options) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('sort');
  const sort = options.some((option) => option.value === requested) ? requested : options[0].value;

  function setSort(value) {
    // Replaced, so Back leaves the list rather than stepping through each sort tried.
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (value === options[0].value) {
        next.delete('sort');
      }
      else {
        next.set('sort', value);
      }

      return next;
    }, { replace: true });
  }

  return [sort, setSort];
}
