-- Trigram indexes serve the navbar search's contains-matching (ILIKE '%text%'), which a btree can't.
create extension if not exists pg_trgm;

create index "GuidesTitleTrigramIndex" on "Guides" using gin ("Title" gin_trgm_ops);
create index "BuildsNameTrigramIndex" on "Builds" using gin ("Name" gin_trgm_ops);
create index "NewsArticlesTitleTrigramIndex" on "NewsArticles" using gin ("Title" gin_trgm_ops);

-- Newest-first lists read the first rows of the index instead of sorting the table.
create index "GuidesPublishedAtIdIndex" on "Guides" ("PublishedAt" desc, "Id" desc);
create index "BuildsPublishedAtIdIndex" on "Builds" ("PublishedAt" desc, "Id" desc);
create index "NewsArticlesPublishedAtIdIndex" on "NewsArticles" ("PublishedAt" desc, "Id" desc);
