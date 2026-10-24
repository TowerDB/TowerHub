// Groups a subject's changes into runs that share an ability, so each ability's name shows once.
// Changes with no ability form groups of their own, with a null ability.
export function groupByAbility(changes) {
  return changes.reduce((groups, change) => {
    const last = groups[groups.length - 1];
    if (last && last.ability === change.ability) {
      last.changes.push(change);
    }
    else {
      groups.push({ ability: change.ability, changes: [change] });
    }
    return groups;
  }, []);
}
