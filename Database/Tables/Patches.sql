-- Versioned data is read as of a patch, ordered by ReleasedOn then Id.
create table "Patches" (
  "Id" integer generated always as identity primary key,
  "Version" text not null unique,
  "ReleasedOn" date not null
);
