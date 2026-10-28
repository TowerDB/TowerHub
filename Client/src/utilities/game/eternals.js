// Options for a SelectFilter: each eternal, by slug. The eternals are null while they load.
export function getEternalOptions(eternals) {
  return (eternals ?? []).map((eternal) => ({ value: eternal.slug, label: eternal.name }));
}
