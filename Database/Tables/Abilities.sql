-- Stable identity only. Anything a patch can change lives in AbilityVersions.
-- Owners point here: Eternals.AbilityId for a core ability, ItemAbilities for an item's.
create table "Abilities" (
  "Id" integer generated always as identity primary key
);
