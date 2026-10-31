-- Admins write the few General and Eternal guides, and everything else is a community guide. A community guide's
-- subcategory only picks the template it's written in, so it isn't stored.
create type "GuideCategory" as enum ('General', 'Eternal', 'Community');

-- The defaults make every guide so far a published community guide, and keep the previous code's inserts working.
-- A draft's "PublishedAt" is when it was started, until publishing it sets the real date. A guide's category says what
-- it is, so guides no longer point at an eternal. Guides and builds are addressed by slug. The slug defaults only serve
-- the previous code's inserts, which set no slug, until the deploy finishes.
alter table "Guides"
  add column "Category" "GuideCategory" not null default 'Community',
  add column "IsPublished" boolean not null default true,
  add column "Slug" text not null default gen_random_uuid()::text,
  drop column "EternalId";

alter table "Builds" add column "Slug" text not null default gen_random_uuid()::text;

-- What Slugs.Claim does, for the rows already here.
create function pg_temp."ClaimSlug"(name text, fallback text, taken text[]) returns text as $$
declare
  base text := trim(both '-' from regexp_replace(regexp_replace(lower(name), '[''"’]', '', 'g'), '[^a-z0-9]+', '-', 'g'));
  slug text;
  suffix integer := 2;
begin
  if base = '' then
    base := fallback;
  end if;

  slug := base;
  while slug = any(taken) loop
    slug := base || '-' || suffix;
    suffix := suffix + 1;
  end loop;

  return slug;
end;
$$ language plpgsql;

do $$
declare
  target record;
  slug text;
  taken text[] := array['new', 'authors', 'drafts'];
begin
  for target in select "Id", "Title" from "Guides" order by "Id" loop
    slug := pg_temp."ClaimSlug"(target."Title", 'guide', taken);
    taken := taken || slug;
    update "Guides" set "Slug" = slug where "Id" = target."Id";
  end loop;
end;
$$;

do $$
declare
  target record;
  slug text;
  taken text[] := array['new', 'authors'];
begin
  for target in select "Id", "Name" from "Builds" order by "Id" loop
    slug := pg_temp."ClaimSlug"(target."Name", 'build', taken);
    taken := taken || slug;
    update "Builds" set "Slug" = slug where "Id" = target."Id";
  end loop;
end;
$$;

create unique index "GuidesSlugKey" on "Guides" (lower("Slug"));
create unique index "BuildsSlugKey" on "Builds" (lower("Slug"));

-- The reports feed links to guides and builds by slug.
create or replace view "ReportTallies" as
select
  'Guides'::text as "Target",
  guide."Id" as "TargetId",
  null::integer as "CommentTargetId",
  guide."AuthorId",
  guide."Title" as "Text",
  count(*)::integer as "Count",
  max(report."ReportedAt") as "LastReportedAt",
  guide."Slug"
from "GuideReports" report
join "Guides" guide on guide."Id" = report."GuideId"
group by guide."Id"
union all
select 'Builds', build."Id", null, build."AuthorId", build."Name", count(*)::integer, max(report."ReportedAt"), build."Slug"
from "BuildReports" report
join "Builds" build on build."Id" = report."BuildId"
group by build."Id"
union all
select 'NewsComments', comment."Id", comment."NewsArticleId", comment."AuthorId", comment."Body", count(*)::integer, max(report."ReportedAt"), null
from "NewsCommentReports" report
join "NewsComments" comment on comment."Id" = report."CommentId"
group by comment."Id"
union all
select 'GuideComments', comment."Id", comment."GuideId", comment."AuthorId", comment."Body", count(*)::integer, max(report."ReportedAt"), null
from "GuideCommentReports" report
join "GuideComments" comment on comment."Id" = report."CommentId"
group by comment."Id"
union all
select 'BuildComments', comment."Id", comment."BuildId", comment."AuthorId", comment."Body", count(*)::integer, max(report."ReportedAt"), null
from "BuildCommentReports" report
join "BuildComments" comment on comment."Id" = report."CommentId"
group by comment."Id";
