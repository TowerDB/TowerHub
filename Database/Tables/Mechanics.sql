-- Glossary terms.
create table "Mechanics" (
  "Id" integer generated always as identity primary key,
  "Name" text not null unique,
  "Definition" text not null
);
