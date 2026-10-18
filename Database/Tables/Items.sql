-- Stable identity only. Anything a patch can change lives in ItemVersions.
create table "Items" (
  "Id" integer generated always as identity primary key,
  "Slug" text not null unique,
  -- The API identifier without its _lvlN suffix (item_E04_crown), or metaAbility_* for anchors.
  "GameIdentifier" text not null unique,
  "Slot" "ItemSlot" not null,
  "EternalId" integer references "Eternals" ("Id") -- null for generic items and anchors
);

create index "ItemsEternalIdIndex" on "Items" ("EternalId");
