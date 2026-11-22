create type "ClipPlatform" as enum ('YouTube', 'Twitch', 'Medal');

-- Clip of the Week. Weeks run Monday to Sunday in UTC: a clip submitted in one week is voted on through the next, and the
-- most liked is featured the week after that. A user submits one clip a week, and submitting again replaces it. A clip is
-- the platform's video however its link was written, and no one submits it again in any week. Deleting a clip frees both,
-- so a user whose clip an admin deleted can submit another that week.
create table "Clips" (
  "Id" integer generated always as identity primary key,
  "SubmitterId" integer not null references "Users" ("Id") on delete cascade,
  "Title" text not null, -- plain text
  "Platform" "ClipPlatform" not null,
  "VideoId" text not null, -- the platform's id for the video, which its link and player are built from
  "Week" date not null, -- the Monday that starts the week it was submitted in
  constraint "ClipsTitleCheck" check (char_length("Title") between 3 and 50),
  constraint "ClipsSubmitterIdWeekKey" unique ("SubmitterId", "Week"),
  constraint "ClipsPlatformVideoIdKey" unique ("Platform", "VideoId")
);

create index "ClipsWeekIndex" on "Clips" ("Week");

-- One rating per user per clip, which is final. A dislike counts for nothing: the winner is the clip with the most likes.
create table "ClipRatings" (
  "ClipId" integer not null references "Clips" ("Id") on delete cascade,
  "UserId" integer not null references "Users" ("Id") on delete cascade,
  "IsLiked" boolean not null,
  "RatedAt" timestamptz not null,
  primary key ("ClipId", "UserId")
);

create index "ClipRatingsUserIdIndex" on "ClipRatings" ("UserId");

create table "ClipReports" (
  "ClipId" integer not null references "Clips" ("Id") on delete cascade,
  "ReporterId" integer not null references "Users" ("Id") on delete cascade,
  "ReportedAt" timestamptz not null,
  primary key ("ClipId", "ReporterId")
);

-- Adds reported clips, and the platform and video the admins' feed plays a clip from, which are null for everything else.
create or replace view "ReportTallies" as
select
  'Guides'::text as "Target",
  guide."Id" as "TargetId",
  null::integer as "CommentTargetId",
  guide."AuthorId",
  guide."Title" as "Text",
  count(*)::integer as "Count",
  max(report."ReportedAt") as "LastReportedAt",
  guide."Slug",
  null::"ClipPlatform" as "ClipPlatform",
  null::text as "ClipVideoId"
from "GuideReports" report
join "Guides" guide on guide."Id" = report."GuideId"
group by guide."Id"
union all
select 'Builds', build."Id", null, build."AuthorId", build."Name", count(*)::integer, max(report."ReportedAt"), build."Slug", null, null
from "BuildReports" report
join "Builds" build on build."Id" = report."BuildId"
group by build."Id"
union all
select 'NewsComments', comment."Id", comment."NewsArticleId", comment."AuthorId", comment."Body", count(*)::integer, max(report."ReportedAt"), null, null, null
from "NewsCommentReports" report
join "NewsComments" comment on comment."Id" = report."CommentId"
group by comment."Id"
union all
select 'GuideComments', comment."Id", comment."GuideId", comment."AuthorId", comment."Body", count(*)::integer, max(report."ReportedAt"), null, null, null
from "GuideCommentReports" report
join "GuideComments" comment on comment."Id" = report."CommentId"
group by comment."Id"
union all
select 'BuildComments', comment."Id", comment."BuildId", comment."AuthorId", comment."Body", count(*)::integer, max(report."ReportedAt"), null, null, null
from "BuildCommentReports" report
join "BuildComments" comment on comment."Id" = report."CommentId"
group by comment."Id"
union all
select 'Clips', clip."Id", null, clip."SubmitterId", clip."Title", count(*)::integer, max(report."ReportedAt"), null, clip."Platform", clip."VideoId"
from "ClipReports" report
join "Clips" clip on clip."Id" = report."ClipId"
group by clip."Id";

-- Badges users earn and choose from to show beside their name. They're cosmetic and give no permissions, which stay on
-- "Users"."UserRole". The client draws each badge's icon by its Id, so these ids are fixed: add new badges after them.
create table "Badges" (
  "Id" integer generated always as identity primary key,
  "Name" text not null,
  "Description" text not null -- the tooltip
);

create table "UserBadges" (
  "UserId" integer not null references "Users" ("Id") on delete cascade,
  "BadgeId" integer not null references "Badges" ("Id") on delete cascade,
  primary key ("UserId", "BadgeId")
);

-- The badge a user shows, which has to be one they've earned. Taking the badge away clears it.
alter table "Users" add column "DisplayedBadgeId" integer;
alter table "Users" add constraint "UsersDisplayedBadgeIdForeignKey"
  foreign key ("Id", "DisplayedBadgeId") references "UserBadges" ("UserId", "BadgeId") on delete set null ("DisplayedBadgeId");

insert into "Badges" ("Name", "Description") values
  ('Admin', 'This user is a TowerHub administrator'),
  ('Creator', 'This user is a TowerHub creator'),
  ('Bonfire Studios', 'This user is a Bonfire Studios developer');

-- Admins and creators earn their badge, which they show until they pick another.
insert into "UserBadges" ("UserId", "BadgeId")
select users."Id", badge."Id"
from "Users" users
join "Badges" badge on badge."Name" = users."UserRole"::text
where users."UserRole" in ('Admin', 'Creator');

update "Users" users
set "DisplayedBadgeId" = earned."BadgeId"
from "UserBadges" earned
join "Badges" badge on badge."Id" = earned."BadgeId"
where earned."UserId" = users."Id" and badge."Name" = users."UserRole"::text;
