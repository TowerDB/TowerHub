-- Every user has a Discord ID now, so Steam's is dropped. The previous code never reads or writes "SteamId", so it still
-- works against this while the deploy finishes. Fails, changing nothing, if any user is still without a "DiscordId".
alter table "Users" alter column "DiscordId" set not null;
alter table "Users" drop column "SteamId";
