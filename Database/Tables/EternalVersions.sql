-- One row per patch that changed the eternal, not one per patch.
create table "EternalVersions" (
  "Id" integer generated always as identity primary key,
  "EternalId" integer not null references "Eternals" ("Id"),
  "PatchId" integer not null references "Patches" ("Id"),
  "Name" text not null,
  "Title" text not null,
  "Description" text not null,
  "IconPath" text not null,
  "SetBonusName" text not null,
  "SetBonusDescription" text not null,
  "IsActive" boolean not null, -- in rotation
  constraint "EternalVersionsEternalIdPatchIdKey" unique ("EternalId", "PatchId")
);
