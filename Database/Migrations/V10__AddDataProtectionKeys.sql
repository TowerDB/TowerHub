-- The keys ASP.NET encrypts the sign-in cookie with, so sign-ins outlast a deploy.
create table "DataProtectionKeys" (
  "Id" integer generated always as identity primary key,
  "FriendlyName" text,
  "Xml" text
);
