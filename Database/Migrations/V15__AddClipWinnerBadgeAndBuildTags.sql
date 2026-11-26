alter type "Tag" add value 'Meta';
alter type "Tag" add value 'OffMeta';
alter type "Tag" add value 'BeginnerFriendly';

-- A badge's tooltip shows its name above its description.
update "Badges" set "Name" = 'TowerHub Admin', "Description" = 'This user is an administrator' where "Id" = 1;
update "Badges" set "Name" = 'TowerHub Creator', "Description" = 'This user is a creator' where "Id" = 2;
update "Badges" set "Description" = 'This user is a developer' where "Id" = 3;

-- Id 4, which the server awards by and the client draws by.
insert into "Badges" ("Name", "Description") values
  ('Main Character', 'This user has won Clip of the Week');
