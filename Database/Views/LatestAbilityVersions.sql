-- Each ability's current version: the one from the most recently released patch.
create or replace view "LatestAbilityVersions" as
select distinct on (version."AbilityId")
  version."AbilityId",
  version."Id" as "AbilityVersionId"
from "AbilityVersions" version
join "Patches" patch on patch."Id" = version."PatchId"
order by version."AbilityId", patch."ReleasedOn" desc, version."PatchId" desc;
