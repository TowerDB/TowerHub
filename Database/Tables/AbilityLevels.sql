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
