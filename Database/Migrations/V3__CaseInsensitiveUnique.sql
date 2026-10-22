-- Unique text values are unique regardless of case. A unique constraint can't hold an expression, so each becomes an index.
alter table "Patches" drop constraint "Patches_Version_key";
alter table "Mechanics" drop constraint "Mechanics_Name_key";
alter table "Stats" drop constraint "Stats_Name_key";
alter table "Eternals" drop constraint "Eternals_Slug_key";
alter table "Items" drop constraint "Items_Slug_key";
alter table "Items" drop constraint "Items_GameIdentifier_key";
alter table "NewsArticles" drop constraint "NewsArticles_Slug_key";

create unique index "PatchesVersionKey" on "Patches" (lower("Version"));
create unique index "MechanicsNameKey" on "Mechanics" (lower("Name"));
create unique index "StatsNameKey" on "Stats" (lower("Name"));
create unique index "EternalsSlugKey" on "Eternals" (lower("Slug"));
create unique index "ItemsSlugKey" on "Items" (lower("Slug"));
create unique index "ItemsGameIdentifierKey" on "Items" (lower("GameIdentifier"));
create unique index "NewsArticlesSlugKey" on "NewsArticles" (lower("Slug"));
