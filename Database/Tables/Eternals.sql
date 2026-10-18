-- Stable identity only. Anything a patch can change lives in EternalVersions.
-- Id is the game's E number, so E04 (eternal_E04) is 4.
create table "Eternals" (
  "Id" integer primary key,
  "Slug" text not null unique,
  "AbilityId" integer not null unique references "Abilities" ("Id") -- core ability
);
