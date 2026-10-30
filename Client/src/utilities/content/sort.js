// The orders a feed or list can be in, the first being the default. Each value is the API's Sort,
// which it reads ignoring case, and what a list page's address carries as ?sort=.
export const sortOptions = [
  { value: 'latest', label: 'Latest' },
  { value: 'trending', label: 'Trending' },
  { value: 'top', label: 'Top' },
];

// A list page's address in the sort. The default is left out, as useSortParam reads it.
export function toSortedPath(path, sort, options) {
  return sort === options[0].value ? path : `${path}${path.includes('?') ? '&' : '?'}sort=${sort}`;
}
