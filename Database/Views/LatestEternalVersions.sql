-- Each eternal's current version: the one from the most recently released patch.
create or replace view "LatestEternalVersions" as
select distinct on (version."EternalId")
  version."EternalId",
  version."Id" as "EternalVersionId"
from "EternalVersions" version
join "Patches" patch on patch."Id" = version."PatchId"
order by version."EternalId", patch."ReleasedOn" desc, version."PatchId" desc;
