-- TowerHub's own accounts, which publish news. No one signs in to them: a real SteamID64 starts at 76561197960265728, so
-- the made-up Steam IDs 1 and 2 never match anyone. Their names have a space, which a username chosen at sign-up can't, so
-- no one can take them.
insert into "Users" ("SteamId", "Username") values (1, 'TowerHub Official'), (2, 'Arkheron Official');

-- Steam's announcements are all this site imports, so the developer update and community categories go. Postgres can't
-- drop an enum value, so the type is replaced.
alter type "NewsCategory" rename to "NewsCategoryOld";
create type "NewsCategory" as enum ('Announcement', 'News', 'PatchNotes');
alter table "NewsArticles" alter column "Category" type "NewsCategory" using (
  case "Category"::text when 'Community' then 'Announcement' when 'DeveloperUpdate' then 'Announcement' else "Category"::text end
)::"NewsCategory";
drop type "NewsCategoryOld";

-- The Steam announcement an article was imported from. Null for TowerHub's own articles.
alter table "NewsArticles" add column "SteamGid" text unique;
