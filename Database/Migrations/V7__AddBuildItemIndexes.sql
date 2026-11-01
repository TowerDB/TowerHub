-- The builds list filters by eternal or item across all six slots, which needs an index on each.
create index "BuildsCrownIdIndex" on "Builds" ("CrownId");
create index "BuildsAmuletIdIndex" on "Builds" ("AmuletId");
create index "BuildsFirstWeaponIdIndex" on "Builds" ("FirstWeaponId");
create index "BuildsSecondWeaponIdIndex" on "Builds" ("SecondWeaponId");
create index "BuildsAnchorIdIndex" on "Builds" ("AnchorId");
create index "BuildsConsumableIdIndex" on "Builds" ("ConsumableId");
