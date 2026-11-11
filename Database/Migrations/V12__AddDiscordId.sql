-- Sign-in moves from Steam to Discord. "SteamId" stays until every user has a "DiscordId", but a user created from now on
-- has none.
alter table "Users" add column "DiscordId" bigint unique; -- Discord's user id (a snowflake); null until set by hand for a user from Steam
alter table "Users" alter column "SteamId" drop not null;

-- TowerHub's own accounts keep made-up ids no one can sign in with: a real Discord id is far above 2.
update "Users" set "DiscordId" = "SteamId" where "SteamId" in (1, 2);
