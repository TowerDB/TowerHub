-- A full snapshot of the ability as of a patch. Its levels, stats and mechanics hang off the version.
create table "AbilityVersions" (
  "Id" integer generated always as identity primary key,
  "AbilityId" integer not null references "Abilities" ("Id"),
  "PatchId" integer not null references "Patches" ("Id"),
  "Name" text not null,
  "Description" text not null, -- keeps the game's [keyword tag=...] markup
  "IconPath" text not null,
  constraint "AbilityVersionsAbilityIdPatchIdKey" unique ("AbilityId", "PatchId")
);
