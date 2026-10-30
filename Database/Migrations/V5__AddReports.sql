-- One report per user per guide, build or comment, as each target has its own table. Deleting the target or the
-- reporter's account deletes the report, and an admin dismissing them deletes them all.

create table "GuideReports" (
  "GuideId" integer not null references "Guides" ("Id") on delete cascade,
  "ReporterId" integer not null references "Users" ("Id") on delete cascade,
  "ReportedAt" timestamptz not null,
  primary key ("GuideId", "ReporterId")
);

create table "BuildReports" (
  "BuildId" integer not null references "Builds" ("Id") on delete cascade,
  "ReporterId" integer not null references "Users" ("Id") on delete cascade,
  "ReportedAt" timestamptz not null,
  primary key ("BuildId", "ReporterId")
);

create table "NewsCommentReports" (
  "CommentId" integer not null references "NewsComments" ("Id") on delete cascade,
  "ReporterId" integer not null references "Users" ("Id") on delete cascade,
  "ReportedAt" timestamptz not null,
  primary key ("CommentId", "ReporterId")
);

create table "GuideCommentReports" (
  "CommentId" integer not null references "GuideComments" ("Id") on delete cascade,
  "ReporterId" integer not null references "Users" ("Id") on delete cascade,
  "ReportedAt" timestamptz not null,
  primary key ("CommentId", "ReporterId")
);

create table "BuildCommentReports" (
  "CommentId" integer not null references "BuildComments" ("Id") on delete cascade,
  "ReporterId" integer not null references "Users" ("Id") on delete cascade,
  "ReportedAt" timestamptz not null,
  primary key ("CommentId", "ReporterId")
);

-- Each guide, build and comment users have reported, with how many have and who wrote it, for the admins' feed. Target
-- names the table the row counts, as the API's ReportTarget does. It's text rather than an enum, so a new kind of report
-- only changes this view. Text is a guide's title, a build's name or a comment's body, and CommentTargetId the article,
-- guide or build a comment is on.
create or replace view "ReportTallies" as
select
  'Guides'::text as "Target",
  guide."Id" as "TargetId",
  null::integer as "CommentTargetId",
  guide."AuthorId",
  guide."Title" as "Text",
  count(*)::integer as "Count",
  max(report."ReportedAt") as "LastReportedAt"
from "GuideReports" report
join "Guides" guide on guide."Id" = report."GuideId"
group by guide."Id"
union all
select 'Builds', build."Id", null, build."AuthorId", build."Name", count(*)::integer, max(report."ReportedAt")
from "BuildReports" report
join "Builds" build on build."Id" = report."BuildId"
group by build."Id"
union all
select 'NewsComments', comment."Id", comment."NewsArticleId", comment."AuthorId", comment."Body", count(*)::integer, max(report."ReportedAt")
from "NewsCommentReports" report
join "NewsComments" comment on comment."Id" = report."CommentId"
group by comment."Id"
union all
select 'GuideComments', comment."Id", comment."GuideId", comment."AuthorId", comment."Body", count(*)::integer, max(report."ReportedAt")
from "GuideCommentReports" report
join "GuideComments" comment on comment."Id" = report."CommentId"
group by comment."Id"
union all
select 'BuildComments', comment."Id", comment."BuildId", comment."AuthorId", comment."Body", count(*)::integer, max(report."ReportedAt")
from "BuildCommentReports" report
join "BuildComments" comment on comment."Id" = report."CommentId"
group by comment."Id";
