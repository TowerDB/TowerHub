-- Each item's current version: the one from the most recently released patch.
create or replace view "LatestItemVersions" as
select distinct on (version."ItemId")
  version."ItemId",
  version."Id" as "ItemVersionId"
from "ItemVersions" version
join "Patches" patch on patch."Id" = version."PatchId"
order by version."ItemId", patch."ReleasedOn" desc, version."PatchId" desc;
