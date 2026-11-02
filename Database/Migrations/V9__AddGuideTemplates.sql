-- The key of the client's template a guide was written in, set when it's started and never changed, so editing the
-- template's sections doesn't change which template a guide opens in.
alter table "Guides" add column "Template" text;

-- What the client used to find by the guide's headings: the template whose first section the body has.
update "Guides" guide
set "Template" = template."Key"
from (
  values
    ('General', 'beginners', 'Core gameplay and match objectives'),
    ('General', 'game-modes', 'Ascension'),
    ('General', 'ascension-mode', 'Match structure and objectives'),
    ('General', 'spires-mode', 'Floor progression and match structure'),
    ('General', 'relics-and-items', 'Weapons, Crowns, and Amulets'),
    ('General', 'buildcrafting', 'Full Eternal sets versus Shattered builds'),
    ('General', 'combat-and-mechanics', 'Aiming and camera control'),
    ('General', 'maps-and-exploration', 'Map layouts and navigation'),
    ('General', 'team-strategy', 'Building a balanced team'),
    ('General', 'advanced-tips', 'Advanced looting strategies')
) as template("Category", "Key", "Heading")
where guide."Category" = template."Category"::"GuideCategory"
  and guide."Body" like '%## ' || template."Heading" || E'\n%';

update "Guides"
set "Template" = case "Category"
  when 'General' then 'advanced-tips'
  when 'Eternal' then 'eternal'
  else case
    when "Body" like '%## Overview and playstyle' || E'\n%'
      or "Body" like '%## Rotation' || E'\n%' then 'community-eternal'
    else 'community-general'
  end
end
where "Template" is null;

alter table "Guides" alter column "Template" set not null;
