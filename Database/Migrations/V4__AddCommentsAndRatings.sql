-- Each target has its own comments table so deleting a guide, build or article deletes its comments.
-- A reply must sit under a comment on the same target, which the composite foreign key enforces: it needs
-- a unique ("Id", target) to point at. It is null for a top-level comment, which skips the check.
-- A comment with replies is soft-deleted (DeletedAt) so the thread survives; one without is deleted.
-- Deleting an account deletes its comments and, with them, the replies under them.

create table "NewsComments" (
  "Id" integer generated always as identity primary key,
  "NewsArticleId" integer not null references "NewsArticles" ("Id") on delete cascade,
  "ParentId" integer,
  "AuthorId" integer not null references "Users" ("Id") on delete cascade,
  "Body" text not null, -- plain text
  "PublishedAt" timestamptz not null,
  "UpdatedAt" timestamptz, -- null until edited
  "DeletedAt" timestamptz,
  constraint "NewsCommentsBodyCheck" check (char_length("Body") between 1 and 500),
  constraint "NewsCommentsIdNewsArticleIdKey" unique ("Id", "NewsArticleId"),
  constraint "NewsCommentsParentFkey" foreign key ("ParentId", "NewsArticleId")
    references "NewsComments" ("Id", "NewsArticleId") on delete cascade
);

create index "NewsCommentsNewsArticleIdIndex" on "NewsComments" ("NewsArticleId", "PublishedAt");
create index "NewsCommentsParentIdIndex" on "NewsComments" ("ParentId");
create index "NewsCommentsAuthorIdIndex" on "NewsComments" ("AuthorId");

create table "GuideComments" (
  "Id" integer generated always as identity primary key,
  "GuideId" integer not null references "Guides" ("Id") on delete cascade,
  "ParentId" integer,
  "AuthorId" integer not null references "Users" ("Id") on delete cascade,
  "Body" text not null, -- plain text
  "PublishedAt" timestamptz not null,
  "UpdatedAt" timestamptz, -- null until edited
  "DeletedAt" timestamptz,
  constraint "GuideCommentsBodyCheck" check (char_length("Body") between 1 and 500),
  constraint "GuideCommentsIdGuideIdKey" unique ("Id", "GuideId"),
  constraint "GuideCommentsParentFkey" foreign key ("ParentId", "GuideId")
    references "GuideComments" ("Id", "GuideId") on delete cascade
);

create index "GuideCommentsGuideIdIndex" on "GuideComments" ("GuideId", "PublishedAt");
create index "GuideCommentsParentIdIndex" on "GuideComments" ("ParentId");
create index "GuideCommentsAuthorIdIndex" on "GuideComments" ("AuthorId");

create table "BuildComments" (
  "Id" integer generated always as identity primary key,
  "BuildId" integer not null references "Builds" ("Id") on delete cascade,
  "ParentId" integer,
  "AuthorId" integer not null references "Users" ("Id") on delete cascade,
  "Body" text not null, -- plain text
  "PublishedAt" timestamptz not null,
  "UpdatedAt" timestamptz, -- null until edited
  "DeletedAt" timestamptz,
  constraint "BuildCommentsBodyCheck" check (char_length("Body") between 1 and 500),
  constraint "BuildCommentsIdBuildIdKey" unique ("Id", "BuildId"),
  constraint "BuildCommentsParentFkey" foreign key ("ParentId", "BuildId")
    references "BuildComments" ("Id", "BuildId") on delete cascade
);

create index "BuildCommentsBuildIdIndex" on "BuildComments" ("BuildId", "PublishedAt");
create index "BuildCommentsParentIdIndex" on "BuildComments" ("ParentId");
create index "BuildCommentsAuthorIdIndex" on "BuildComments" ("AuthorId");

-- One rating per user, which they can change. Averages and counts are derived, never stored.
create table "GuideRatings" (
  "GuideId" integer not null references "Guides" ("Id") on delete cascade,
  "UserId" integer not null references "Users" ("Id") on delete cascade,
  "Value" smallint not null check ("Value" between 1 and 5),
  "RatedAt" timestamptz not null, -- when it was last set
  primary key ("GuideId", "UserId")
);

create index "GuideRatingsUserIdIndex" on "GuideRatings" ("UserId");

create table "BuildRatings" (
  "BuildId" integer not null references "Builds" ("Id") on delete cascade,
  "UserId" integer not null references "Users" ("Id") on delete cascade,
  "Value" smallint not null check ("Value" between 1 and 5),
  "RatedAt" timestamptz not null, -- when it was last set
  primary key ("BuildId", "UserId")
);

create index "BuildRatingsUserIdIndex" on "BuildRatings" ("UserId");
