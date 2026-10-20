create table "AbilityMechanics" (
  "AbilityVersionId" integer not null references "AbilityVersions" ("Id") on delete cascade,
  "MechanicId" integer not null references "Mechanics" ("Id"),
  "UnlockedAtLevel" smallint not null default 1
    constraint "AbilityMechanicsUnlockedAtLevelCheck" check ("UnlockedAtLevel" between 1 and 3),
  primary key ("AbilityVersionId", "MechanicId")
);

create index "AbilityMechanicsMechanicIdIndex" on "AbilityMechanics" ("MechanicId");
