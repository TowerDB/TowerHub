-- The schema: enums, then tables (each after the tables it references), then views, then TowerHub's own accounts.

-- Enums/ItemSlot.sql
create type "ItemSlot" as enum ('Weapon', 'Amulet', 'Crown', 'Consumable', 'Anchor');

-- Enums/NewsCategory.sql
create type "NewsCategory" as enum ('Announcement', 'News', 'PatchNotes');

-- Enums/Role.sql
create type "Role" as enum ('User', 'Creator', 'Admin');

-- Enums/Unit.sql
create type "Tag" as enum ('Frontline', 'Sustain', 'Mobile', 'Nuker', 'Utility');

create type "Unit" as enum ('Seconds', 'Meters', 'Percent', 'Points', 'Count');

-- Tables/Abilities.sql
-- Stable identity only. Anything a patch can change lives in AbilityVersions.
-- Owners point here: Eternals.AbilityId for a core ability, ItemAbilities for an item's.
create table "Abilities" (
  "Id" integer generated always as identity primary key
);

-- Tables/Patches.sql
-- Versioned data is read as of a patch, ordered by ReleasedOn then Id.
create table "Patches" (
  "Id" integer generated always as identity primary key,
  "Version" text not null,
  "ReleasedOn" date not null
);

-- Unique text values are unique regardless of case. A unique constraint can't hold an expression, so each is an index.
create unique index "PatchesVersionKey" on "Patches" (lower("Version"));

-- Tables/AbilityVersions.sql
-- A full snapshot of the ability as of a patch. Its levels, stats and mechanics hang off the version.
create table "AbilityVersions" (
  "Id" integer generated always as identity primary key,
  "AbilityId" integer not null references "Abilities" ("Id"),
  "PatchId" integer not null references "Patches" ("Id"),
  "Name" text not null,
  "Description" text not null,
  "IconPath" text not null,
  constraint "AbilityVersionsAbilityIdPatchIdKey" unique ("AbilityId", "PatchId")
);

-- Tables/AbilityLevels.sql
-- Numbers that vary by level, such as cooldown or ammo, are AbilityStats rows.
create table "AbilityLevels" (
  "Id" integer generated always as identity primary key,
  "AbilityVersionId" integer not null references "AbilityVersions" ("Id") on delete cascade,
  "Level" smallint not null constraint "AbilityLevelsLevelCheck" check ("Level" between 1 and 3),
  -- Display text such as "15 / 15 / 10+10" until damage can be normalized.
  "DamageText" text,
  "UpgradeEffect" text, -- what reaching this level adds
  constraint "AbilityLevelsAbilityVersionIdLevelKey" unique ("AbilityVersionId", "Level")
);

-- Tables/Mechanics.sql
-- Glossary terms.
create table "Mechanics" (
  "Id" integer generated always as identity primary key,
  "Name" text not null,
  "Definition" text not null
);

create unique index "MechanicsNameKey" on "Mechanics" (lower("Name"));

-- Tables/AbilityMechanics.sql
create table "AbilityMechanics" (
  "AbilityVersionId" integer not null references "AbilityVersions" ("Id") on delete cascade,
  "MechanicId" integer not null references "Mechanics" ("Id"),
  "UnlockedAtLevel" smallint not null default 1
    constraint "AbilityMechanicsUnlockedAtLevelCheck" check ("UnlockedAtLevel" between 1 and 3),
  primary key ("AbilityVersionId", "MechanicId")
);

create index "AbilityMechanicsMechanicIdIndex" on "AbilityMechanics" ("MechanicId");

-- Tables/Stats.sql
create table "Stats" (
  "Id" integer generated always as identity primary key,
  "Name" text not null,
  "Unit" "Unit" not null
);

create unique index "StatsNameKey" on "Stats" (lower("Name"));

-- Tables/AbilityStats.sql
create table "AbilityStats" (
  "AbilityLevelId" integer not null references "AbilityLevels" ("Id") on delete cascade,
  "StatId" integer not null references "Stats" ("Id"),
  "Value" numeric(8, 2) not null,
  primary key ("AbilityLevelId", "StatId")
);

-- Tables/Eternals.sql
-- Stable identity only. Anything a patch can change lives in EternalVersions.
-- Id is the game's E number, so E04 (eternal_E04) is 4.
create table "Eternals" (
  "Id" integer primary key,
  "Slug" text not null,
  "AbilityId" integer not null unique references "Abilities" ("Id") -- core ability
);

create unique index "EternalsSlugKey" on "Eternals" (lower("Slug"));

-- Tables/EternalVersions.sql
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

-- Tables/Users.sql
-- Created the first time someone signs in through Steam.
create table "Users" (
  "Id" integer generated always as identity primary key,
  "SteamId" bigint not null unique, -- SteamID64
  "Username" text, -- null until the user chooses one, and never changed after
  "AvatarUrl" text, -- null when the Steam profile couldn't be read
  "UserRole" "Role" not null default 'User',
  "IsBanned" boolean not null default false
);

-- A unique constraint can't hold an expression, so case-insensitive uniqueness takes an index.
create unique index "UsersUsernameKey" on "Users" (lower("Username"));

-- Tables/Guides.sql
create table "Guides" (
  "Id" integer generated always as identity primary key,
  "EternalId" integer references "Eternals" ("Id"), -- null for general guides
  -- Deleting an account deletes its guides, as the privacy policy promises.
  "AuthorId" integer not null references "Users" ("Id") on delete cascade,
  "Title" text not null,
  "Summary" text not null,
  "Body" text not null, -- Markdown
  "PublishedAt" timestamptz not null,
  "UpdatedAt" timestamptz -- null until edited
);

create index "GuidesEternalIdIndex" on "Guides" ("EternalId");
create index "GuidesAuthorIdIndex" on "Guides" ("AuthorId");

-- Tables/Items.sql
-- Stable identity only. Anything a patch can change lives in ItemVersions.
create table "Items" (
  "Id" integer generated always as identity primary key,
  "Slug" text not null,
  -- The API identifier without its _lvlN suffix (item_E04_crown), or metaAbility_* for anchors.
  "GameIdentifier" text not null,
  "Slot" "ItemSlot" not null,
  "EternalId" integer references "Eternals" ("Id") -- null for generic items and anchors
);

create unique index "ItemsSlugKey" on "Items" (lower("Slug"));
create unique index "ItemsGameIdentifierKey" on "Items" (lower("GameIdentifier"));
create index "ItemsEternalIdIndex" on "Items" ("EternalId");

-- Tables/ItemAbilities.sql
-- Weapons have a primary and a secondary attack. Other items have only a primary, and anchors have none.
create table "ItemAbilities" (
  "ItemId" integer not null references "Items" ("Id"),
  "AbilityId" integer not null unique references "Abilities" ("Id"),
  "IsSecondary" boolean not null default false,
  primary key ("ItemId", "IsSecondary")
);

-- Tables/ItemVersions.sql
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

-- Tables/NewsArticles.sql
create table "NewsArticles" (
  "Id" integer generated always as identity primary key,
  "Slug" text not null,
  "Category" "NewsCategory" not null,
  "AuthorId" integer not null references "Users" ("Id"),
  "Title" text not null,
  "Summary" text not null,
  "Body" text not null,
  "PublishedAt" timestamptz not null,
  "SteamGid" text unique, -- the Steam announcement it was imported from; null for TowerHub's own articles
  "ImageUrl" text -- that announcement's cover art; null when it has none
);

create unique index "NewsArticlesSlugKey" on "NewsArticles" (lower("Slug"));

-- Tables/Builds.sql
-- PatchId locks in the game as it was when the build was last saved. Its items, their abilities and their eternals' set
-- bonuses are read as of that patch and compared with their latest versions to show what has changed since.
-- The API checks that each item is in its slot and in the game when the build is saved.
create table "Builds" (
  "Id" integer generated always as identity primary key,
  "AuthorId" integer not null references "Users" ("Id") on delete cascade,
  "PatchId" integer not null references "Patches" ("Id"),
  "Name" text not null,
  "Summary" text not null, -- plain text, not Markdown
  "CrownId" integer not null references "Items" ("Id"),
  "AmuletId" integer not null references "Items" ("Id"),
  "FirstWeaponId" integer not null references "Items" ("Id"),
  "SecondWeaponId" integer not null references "Items" ("Id"),
  "AnchorId" integer not null references "Items" ("Id"),
  "ConsumableId" integer not null references "Items" ("Id"),
  "PublishedAt" timestamptz not null,
  "UpdatedAt" timestamptz, -- null until edited
  constraint "BuildsWeaponsCheck" check ("FirstWeaponId" <> "SecondWeaponId")
);

create index "BuildsAuthorIdIndex" on "Builds" ("AuthorId");

create table "BuildTags" (
  "BuildId" integer not null references "Builds" ("Id") on delete cascade,
  "Tag" "Tag" not null,
  primary key ("BuildId", "Tag")
);

-- Views/LatestAbilityVersions.sql
-- Each ability's current version: the one from the most recently released patch.
create or replace view "LatestAbilityVersions" as
select distinct on (version."AbilityId")
  version."AbilityId",
  version."Id" as "AbilityVersionId"
from "AbilityVersions" version
join "Patches" patch on patch."Id" = version."PatchId"
order by version."AbilityId", patch."ReleasedOn" desc, version."PatchId" desc;

-- Views/LatestEternalVersions.sql
-- Each eternal's current version: the one from the most recently released patch.
create or replace view "LatestEternalVersions" as
select distinct on (version."EternalId")
  version."EternalId",
  version."Id" as "EternalVersionId"
from "EternalVersions" version
join "Patches" patch on patch."Id" = version."PatchId"
order by version."EternalId", patch."ReleasedOn" desc, version."PatchId" desc;

-- Views/LatestItemVersions.sql
-- Each item's current version: the one from the most recently released patch.
create or replace view "LatestItemVersions" as
select distinct on (version."ItemId")
  version."ItemId",
  version."Id" as "ItemVersionId"
from "ItemVersions" version
join "Patches" patch on patch."Id" = version."PatchId"
order by version."ItemId", patch."ReleasedOn" desc, version."PatchId" desc;

-- Data: TowerHub's own accounts, which publish news. No one signs in to them: a real SteamID64 starts at 76561197960265728, so
-- the made-up Steam IDs 1 and 2 never match anyone. Their names have a space, which a username chosen at sign-up can't, so
-- no one can take them.
insert into "Users" ("SteamId", "Username") values (1, 'TowerHub Official'), (2, 'Arkheron Official');
