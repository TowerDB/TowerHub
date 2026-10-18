-- One row per patch that changed the item, not one per patch.
create table "ItemVersions" (
  "Id" integer generated always as identity primary key,
  "ItemId" integer not null references "Items" ("Id"),
  "PatchId" integer not null references "Patches" ("Id"),
  "Name" text not null,
  "Description" text,
  "Lore" text,
  "IconPath" text not null,
  "MaxStackCount" smallint not null default 1, -- only consumables stack
  "IsActive" boolean not null, -- in game; an eternal's item also needs its eternal active
  constraint "ItemVersionsItemIdPatchIdKey" unique ("ItemId", "PatchId")
);
