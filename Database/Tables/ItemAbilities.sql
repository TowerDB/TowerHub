-- Weapons have a primary and a secondary attack. Other items have only a primary, and anchors have none.
create table "ItemAbilities" (
  "ItemId" integer not null references "Items" ("Id"),
  "AbilityId" integer not null unique references "Abilities" ("Id"),
  "IsSecondary" boolean not null default false,
  primary key ("ItemId", "IsSecondary")
);
