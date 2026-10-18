create table "AbilityStats" (
  "AbilityLevelId" integer not null references "AbilityLevels" ("Id") on delete cascade,
  "StatId" integer not null references "Stats" ("Id"),
  "Value" numeric(8, 2) not null,
  primary key ("AbilityLevelId", "StatId")
);
