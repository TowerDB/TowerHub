create table "Stats" (
  "Id" integer generated always as identity primary key,
  "Name" text not null unique,
  "Unit" "Unit" not null
);
