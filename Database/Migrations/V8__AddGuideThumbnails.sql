-- Which of the site's own images a guide's card shows, by the key the client looks it up with (eternal/dahla,
-- map/floor-1, fallback, artwork/concept-art-5 or tower-background). Null shows the fallback image.
alter table "Guides" add column "Thumbnail" text;
