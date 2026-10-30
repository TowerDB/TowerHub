// Options for a SelectFilter: each item, by slug, in alphabetical order. The items are null while
// they load.
export function getItemOptions(items) {
  return (items ?? [])
    .map((item) => ({ value: item.slug, label: item.name }))
    .sort((first, second) => first.label.localeCompare(second.label));
}
