-- Initial game data. The current state is the Arkheron API's build 0.23.0, generated on 2026-10-07 after the 0.23.0a hotfix.
-- Generated from the Bonfire API (api.arkheron.net/items/en-US.json) and JonJBonfireBot's data files,
-- which supply damage text, level 3 effects, rotation, what's in game, eternal titles and the glossary.
-- History back to 0.16.0 is worked back from the patch notes at arkheron.com/en_US/news, so it has only what they give
-- values for: stats, damage text, mechanics, stack sizes, set bonuses, rotation and what's in game. Names, descriptions
-- and lore keep their 0.23.0 text, except set bonuses, whose text follows the notes as nothing else holds their numbers.
-- Where notes disagree, the later ones win. Only patches that change something are listed, dated by their notes, and a
-- rotation made between patches counts from the next one. Items the notes never mention, all out of the game, start at 0.23.0.
-- Run once on an empty database, after the scripts in Enums/ and Tables/:
--   docker compose exec -T db psql -U tower -d tower -v ON_ERROR_STOP=1 < Database/Seed.sql
-- It's a single DO block, so it loads everything or nothing.

do $seed$
declare
  abilityId integer;
  itemId integer;
  versionId integer;
  levelId integer;
begin
  insert into "Mechanics" ("Name", "Definition") values
    ('Airborne Attack', 'An attack or ability that travels over obstacles.'),
    ('Anchor Abilities', 'Powerful abilities that can be purchased at the Shrine of Recollection. Destroyed after a single use.'),
    ('AoE', 'Area of Effect. An attack, ability, or spell that can affect multiple targets.'),
    ('Armor', 'A health bar that stacks on top of your current health and fortitude that sometimes has unique affects.'),
    ('Aura', 'A buff or debuff that emanates from a caster or target location.'),
    ('Banished', 'The affected unit is Phased. They are slowed and cannot attack, heal, take damage, or be targeted.'),
    ('Beacons', 'A special area to ascend to the next floor.'),
    ('Bind', 'The affected unit is stunned if they attempt to sprint or dodge.'),
    ('Blind', 'The affected unit has its vision dramatically reduced.'),
    ('Block', 'The ability to transfer damage to an item.'),
    ('Bounce', 'An attack or ability that hits one target and then bounces to another.'),
    ('Break', 'The affected unit is purged of Buffs and Passives.'),
    ('Breakout', 'An attack or ability that can be used to interrupt and remove the Stun status effect.'),
    ('Build', 'A creation with its own set of abilities and statistics that lasts for a short time before disappearing.'),
    ('Burst-Fire', 'An attack or ability that fires a set number of rounds each time it is used.'),
    ('Channeled Ability', 'Holding down a button uses this ability to its full effect. This action causes the caster to stop taking other actions while channeling. Interruptible.'),
    ('Channeled Attack', 'Holding down the attack button grants a unique ability. This action causes the caster to stop taking other actions while channeling. Interruptible.'),
    ('Charged Attack', 'Holding down the attack button grants a unique ability.'),
    ('Cone Attack', 'An area of effect attack where the damage or effect spreads out from a single point, widening as it extends outwards.'),
    ('Conjured', 'Damage Type. An ability or weapon attack that is summoned or created from memory.'),
    ('Continuous-Shot', 'An attack or ability that can be fired continuously by holding down a button.'),
    ('Cooldown Reduction', 'Ability Cooldowns are reduced and can be used more often.'),
    ('Corrosive', 'Damage Type. Damage is dealt over a period of time rather than instantly. Effective against Fortitude.'),
    ('Crushing', 'Damage Type. Ignores the damage reduction that Fortitude provides.'),
    ('Damage Increase', 'The affected unit has its damage amplified. Capped at +100% increase. Multiple sources of Damage increase stack additively.'),
    ('Damage Mitigation', 'The affected unit takes less damage when attacked. Capped at 80% mitigation. Multiple sources of Damage Mitigation stack additively.'),
    ('Damage over Time', 'Damage Type. Damage is dealt over a period of time rather than instantly.'),
    ('Damage Return', 'Damage dealt to the affected unit is returned back to the attacker. This includes damage type such as Piercing or Crushing.'),
    ('Destroyer', 'Invulnerable enemies that roam around their spawn point, chases and locks onto players who are within their view.'),
    ('Disarm', 'The affected unit can no longer attack or use abilities but they can move and dodge as normal.'),
    ('Displacement', 'The affected is pushed or pulled in a unique direction determined by the caster.'),
    ('Embed', 'An attack or ability that sticks to targets or the environment.'),
    ('Empowered', 'A state that is gained through damaging, blocking or eliminating enemy players as well as healing with abilities (but not consumables or healing anchors); a comeback mechanic. While Empowered gain: +30% Damage Increase and +30% Damage Mitigation. Points needed to be empowered: 400 / 300 / 200 (2 / 1 / 0 teammates alive). Max points while empowered: 500 / 400 / 300 (2 / 1 / 0 teammates alive). +1 per 1 damage, +0.5 per 1 heal (heal abilities only), +0.5 per block, +75 per revival. Minor Eliminations give you % x 1 points (20% x 1 = 20 points). Major Eliminations give you % x 2.5 points (80% x 2.5 = 200 points). Eliminations are based off of individual, not team or other players involved. 10 points decay per second.'),
    ('Essence', 'Health or HP. A player has a max of 200 health split into segments of 25.'),
    ('Exhaust', 'The affected unit is temporarily unable to use its Endurance to Dodge.'),
    ('Exploding', 'An ability or attack that damages multiple enemies in a radius around the initial target.'),
    ('Fortitude', 'The blue bar on top of the health bar. A player has 100 Fortitude split into segments of 25. Non-piercing damage is dealt to Fortitude before health. Non-crushing damage can deal a max of 25 damage at a time to fortitude. Fortitude "gates" damage at each breakpoint of 25 fortitude. Example: A player is at 80 fortitude and is hit with a 20 damage (non-crushing) attack. That player only takes 5 damage as the "gate" at 75 fortitude prevents them from taking more.'),
    ('Freeze', 'The affected unit is unable to move or take actions.'),
    ('Grab', 'The affected unit is grappled and is unable to move or take actions until released.'),
    ('Heal', 'Regain Health and/or Fortitude.'),
    ('Homing', 'This attack or ability will seek out the closest eligible target.'),
    ('Invisible', 'The affected unit is not visible to the enemy but remains visible to party members. Attacking exits this state.'),
    ('Invulnerable', 'The affected unit is immune to damage.'),
    ('Knockback', 'The attack or ability pushes the target away from the attacker.'),
    ('Lifesteal', 'Damage Type. Grants healing based on a percentage of damage dealt.'),
    ('Major Elimination', 'Awarded to the player who dealt the highest percentage of damage to a target.'),
    ('Minor Elimination', 'Awarded to any player who dealt damage to a target but did not have the highest percentage share.'),
    ('Movement Increase', 'The affected unit has its movement speed increased.'),
    ('Negates Crushing', 'The affected unit ignores the effect of crushing attacks and takes damage as normal.'),
    ('Negates Piercing', 'The affected unit ignores the effect of piercing attacks and takes damage as normal.'),
    ('Overheat', 'An attack or ability that needs to cooldown after extended use.'),
    ('Pass Through', 'An attack or ability that hits every target in its path.'),
    ('Phased', 'The affected unit cannot attack, heal, take damage, or be targeted.'),
    ('Piercing', 'Damage Type. Bypasses Fortitude and damages Health.'),
    ('Reflect', 'Outdated, see Damage Return.'),
    ('Remnants', 'The minor NPC enemies that drop Fragments and sometimes Echo items upon death.'),
    ('Reset', 'Refresh the cooldown of an ability.'),
    ('Reset on Kill', 'Refresh the cooldown of this ability when you knock down an opponent.'),
    ('Resilience', 'Outdated, see Damage Mitigation.'),
    ('Root', 'The affected unit is unable to move. A rooted unit can attack and use abilities.'),
    ('Searing Damage Over Time', 'Damage Type. Damage is dealt over a period of time rather than instantly. Effective against unarmored targets.'),
    ('Seeking Revenge', 'A player you recently killed is nearby'),
    ('Shrine', 'A building to buy items from (may also be known as Shop / Collector).'),
    ('Single Target', 'This ability is cast on a single target, ally, or enemy.'),
    ('Silence', 'The affected unit is unable to use abilities, but they can move, dodge, and attack as normal.'),
    ('Single-Shot', 'An attack or ability that fires once each time it is used.'),
    ('Slow', 'The affected unit has its movement speed reduced.'),
    ('Soft Target', 'Outdated, see Homing.'),
    ('Steadfast', 'The affected unit is immune to slows, stuns, roots, and displacement.'),
    ('Stealthed', 'The affected unit is not visible to distant enemies but remains visible to party members and nearby enemies. Attacking, dodging, or interacting with the environment exits this state.'),
    ('Stun', 'The affected unit is unable to move or take actions.'),
    ('Summon', 'A non-player that fights like an ally for a short time. A summon has its own abilities, statistics, and health pool.'),
    ('Targeted Area', 'This ability is aimed. It can affect multiple targets in an area.'),
    ('Teleport', 'A type of movement that instantly moves the caster from one point to another.'),
    ('Tether', 'The affected unit is bound to a location with a limited movement radius. The unit can strain against the Tether to break it via movement or dodges. Teleports and unique movement abilities break it instantly.'),
    ('The Tower', 'The map where the Ascension game mode takes place. Divided into three floors.'),
    ('Throw', 'The affected unit is hurled in a specific direction.'),
    ('Tormentors', 'The major NPC enemies that drop Eternal Items upon death. These enemies are the targets of quests. Variants of Tormentors include: Reaver (axe), Scorcher (fire ball), Oracle (laser beam).'),
    ('Underground Attack', 'An attack that burrows under obstacles.'),
    ('Vulnerable', 'The affected unit take additional damage when attacked.'),
    ('Weaken', 'The affected unit deals less damage when they attack.');

  insert into "Stats" ("Name", "Unit") values
    ('Activation Time Window', 'Seconds'),
    ('Ammo', 'Count'),
    ('Area of Effect Range', 'Meters'),
    ('Aura Range', 'Meters'),
    ('Blind Duration', 'Seconds'),
    ('Bounce', 'Count'),
    ('Cast Time', 'Seconds'),
    ('Channel Time', 'Seconds'),
    ('Cooldown', 'Seconds'),
    ('Damage', 'Points'),
    ('Damage Increase', 'Percent'),
    ('Damage Mitigation', 'Percent'),
    ('Damage Return', 'Percent'),
    ('Damage Shared', 'Percent'),
    ('Distance', 'Meters'),
    ('Durability', 'Points'),
    ('Duration', 'Seconds'),
    ('Exhaust Duration', 'Seconds'),
    ('Healing', 'Points'),
    ('Health', 'Points'),
    ('Lifesteal', 'Percent'),
    ('Max Distance', 'Meters'),
    ('Max Range', 'Meters'),
    ('Reload Time', 'Seconds'),
    ('Root Duration', 'Seconds'),
    ('Slow Duration', 'Seconds'),
    ('Speed Decrease', 'Percent'),
    ('Speed Increase', 'Percent'),
    ('Stun Duration', 'Seconds'),
    ('Tick Interval', 'Seconds'),
    ('Vulnerability', 'Percent'),
    ('Weaken Duration', 'Seconds'),
    ('Weaken Percentage', 'Percent');

  insert into "Patches" ("Version", "ReleasedOn") values
    ('0.16.0', '2026-02-11'),
    ('0.16c', '2026-02-26'),
    ('0.17.0', '2026-03-13'),
    ('0.17.1', '2026-03-13'),
    ('0.18.0.1', '2026-03-19'),
    ('0.18.0.3', '2026-03-30'),
    ('0.19.0.2', '2026-03-31'),
    ('0.19.0.4', '2026-04-02'),
    ('0.19.0.5', '2026-04-06'),
    ('0.19.0.6', '2026-04-08'),
    ('0.19h', '2026-04-16'),
    ('0.19i', '2026-04-22'),
    ('0.19j', '2026-04-23'),
    ('0.20a', '2026-04-29'),
    ('0.20b', '2026-04-30'),
    ('0.20c', '2026-05-06'),
    ('0.20e', '2026-05-13'),
    ('0.20.0', '2026-06-10'),
    ('0.21.0', '2026-07-14'),
    ('0.21.0f', '2026-07-29'),
    ('0.22.0', '2026-08-25'),
    ('0.23.0', '2026-09-15'),
    ('0.23.0a', '2026-09-21');

  -- Dahla (E01)
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "Eternals" ("Id", "Slug", "AbilityId") values (1, 'dahla', abilityId);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (1, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Dahla', 'The Dancer', 'The memories of an entertainer trapped in a moment. Dahla performs for an audience that only she can see. This Eternal is highly mobile, dangerous at any distance, and able to sustain her allies with healing.', 'icons/eternal_E01.png', 'Deep Pockets', 'Max stack of consumables increased', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (1, (select "Id" from "Patches" where "Version" = '0.19.0.2'), 'Dahla', 'The Dancer', 'The memories of an entertainer trapped in a moment. Dahla performs for an audience that only she can see. This Eternal is highly mobile, dangerous at any distance, and able to sustain her allies with healing.', 'icons/eternal_E01.png', 'Deep Pockets', 'Max stack of consumables increased', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (1, (select "Id" from "Patches" where "Version" = '0.19.0.4'), 'Dahla', 'The Dancer', 'The memories of an entertainer trapped in a moment. Dahla performs for an audience that only she can see. This Eternal is highly mobile, dangerous at any distance, and able to sustain her allies with healing.', 'icons/eternal_E01.png', 'Deep Pockets', 'Max stack of consumables increased', true);
  -- Curtain Call
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Curtain Call', 'Pull in distant enemies, stunning them.', 'icons/eternal_E01_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cone Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exhaust'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '35', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 9);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19h'), 'Curtain Call', 'Pull in distant enemies, stunning them.', 'icons/eternal_E01_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cone Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '35', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 26),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 9);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Curtain Call', 'Pull in distant enemies, stunning them.', 'icons/eternal_E01_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cone Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '35', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 9);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.23.0a'), 'Curtain Call', 'Pull in distant enemies, stunning them.', 'icons/eternal_E01_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cone Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '35', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 9);

  -- Irenna (E02)
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "Eternals" ("Id", "Slug", "AbilityId") values (2, 'irenna', abilityId);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (2, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Irenna', 'The Maul', 'The memories of a knight who failed. Irenna is a durable frontline combatant. This Eternal fights like a bear, preferring to maul her enemies.', 'icons/eternal_E02.png', 'Cold-blooded', '25% Increased damage to stunned or slowed enemies', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (2, (select "Id" from "Patches" where "Version" = '0.19.0.4'), 'Irenna', 'The Maul', 'The memories of a knight who failed. Irenna is a durable frontline combatant. This Eternal fights like a bear, preferring to maul her enemies.', 'icons/eternal_E02.png', 'Cold-blooded', '25% Increased damage to stunned or slowed enemies', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (2, (select "Id" from "Patches" where "Version" = '0.19.0.5'), 'Irenna', 'The Maul', 'The memories of a knight who failed. Irenna is a durable frontline combatant. This Eternal fights like a bear, preferring to maul her enemies.', 'icons/eternal_E02.png', 'Cold-blooded', '25% Increased damage to stunned or slowed enemies', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (2, (select "Id" from "Patches" where "Version" = '0.20e'), 'Irenna', 'The Maul', 'The memories of a knight who failed. Irenna is a durable frontline combatant. This Eternal fights like a bear, preferring to maul her enemies.', 'icons/eternal_E02.png', 'Cold-blooded', '25% Increased damage to stunned or slowed enemies', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (2, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Irenna', 'The Maul', 'The memories of a knight who failed. Irenna is a durable frontline combatant. This Eternal fights like a bear, preferring to maul her enemies.', 'icons/eternal_E02.png', 'Cold-blooded', '25% Increased damage to stunned, slowed, or tethered enemies', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (2, (select "Id" from "Patches" where "Version" = '0.22.0'), 'Irenna', 'The Maul', 'The memories of a knight who failed. Irenna is a durable frontline combatant. This Eternal fights like a bear, preferring to maul her enemies.', 'icons/eternal_E02.png', 'Cold-blooded', '25% Increased damage to stunned, slowed, or tethered enemies', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (2, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Irenna', 'The Maul', 'The memories of a knight who failed. Irenna is a durable frontline combatant. This Eternal fights like a bear, preferring to maul her enemies.', 'icons/eternal_E02.png', 'Cold-blooded', '25% Increased damage to stunned, slowed, or tethered enemies', true);
  -- Spiral Strike
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Spiral Strike', 'A spin attack that lifesteals and heals teammates.', 'icons/eternal_E02_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Lifesteal'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25 / 25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 50);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.18.0.1'), 'Spiral Strike', 'A spin attack that lifesteals and heals teammates.', 'icons/eternal_E02_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Lifesteal'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '30 / 30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 50);

  -- Edani (E03)
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "Eternals" ("Id", "Slug", "AbilityId") values (3, 'edani', abilityId);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (3, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Edani', 'The Mistress of Suffering', 'The memories of a tortured writer. Edani knows suffering and wants to share it. Excelling in isolation, this Eternal hooks, claws, and banishes her prey before ripping them apart.', 'icons/eternal_E03.png', 'Ferocious', 'Melee damage increased by 20%', true);
  -- Banish
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Banish', 'Banish an enemy to another realm.', 'icons/eternal_E03_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Single Target'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Phased'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 7);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19.0.4'), 'Banish', 'Banish an enemy to another realm.', 'icons/eternal_E03_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Single Target'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Phased'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19h'), 'Banish', 'Banish an enemy to another realm.', 'icons/eternal_E03_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Single Target'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Phased'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '35', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Banish', 'Banish an enemy to another realm.', 'icons/eternal_E03_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Single Target'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Phased'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '35', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50);

  -- Ravah (E04)
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "Eternals" ("Id", "Slug", "AbilityId") values (4, 'ravah', abilityId);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (4, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Ravah', 'The Fading Huntress', 'The memories of a bounty hunter who was caged in a Tower. Ravah stalks her targets, using smoke and shadow to confuse her enemies. This Eternal deals devastating bursts of damage at long range.', 'icons/eternal_E04.png', 'Distant', 'Ranged damage increased by 20%', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (4, (select "Id" from "Patches" where "Version" = '0.16c'), 'Ravah', 'The Fading Huntress', 'The memories of a bounty hunter who was caged in a Tower. Ravah stalks her targets, using smoke and shadow to confuse her enemies. This Eternal deals devastating bursts of damage at long range.', 'icons/eternal_E04.png', 'Distant', 'Ranged damage increased by 20%', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (4, (select "Id" from "Patches" where "Version" = '0.18.0.1'), 'Ravah', 'The Fading Huntress', 'The memories of a bounty hunter who was caged in a Tower. Ravah stalks her targets, using smoke and shadow to confuse her enemies. This Eternal deals devastating bursts of damage at long range.', 'icons/eternal_E04.png', 'Distant', 'Ranged damage increased by 20%', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (4, (select "Id" from "Patches" where "Version" = '0.19.0.2'), 'Ravah', 'The Fading Huntress', 'The memories of a bounty hunter who was caged in a Tower. Ravah stalks her targets, using smoke and shadow to confuse her enemies. This Eternal deals devastating bursts of damage at long range.', 'icons/eternal_E04.png', 'Distant', 'Ranged damage increased by 20%', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (4, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Ravah', 'The Fading Huntress', 'The memories of a bounty hunter who was caged in a Tower. Ravah stalks her targets, using smoke and shadow to confuse her enemies. This Eternal deals devastating bursts of damage at long range.', 'icons/eternal_E04.png', 'Distant', 'Ranged damage increased by 25%', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (4, (select "Id" from "Patches" where "Version" = '0.21.0f'), 'Ravah', 'The Fading Huntress', 'The memories of a bounty hunter who was caged in a Tower. Ravah stalks her targets, using smoke and shadow to confuse her enemies. This Eternal deals devastating bursts of damage at long range.', 'icons/eternal_E04.png', 'Distant', 'Ranged damage increased by 25%', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (4, (select "Id" from "Patches" where "Version" = '0.22.0'), 'Ravah', 'The Fading Huntress', 'The memories of a bounty hunter who was caged in a Tower. Ravah stalks her targets, using smoke and shadow to confuse her enemies. This Eternal deals devastating bursts of damage at long range.', 'icons/eternal_E04.png', 'Distant', 'Ranged damage increased by 25%', true);
  -- The Parliament
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'The Parliament', 'Summon a damaging ring of owls that follow your ringblade when thrown.', 'icons/eternal_E04_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Aura'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '12 per 0.5s', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 2.75),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19h'), 'The Parliament', 'Summon a damaging ring of owls that follow your ringblade when thrown.', 'icons/eternal_E04_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Aura'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '12 per 0.5s', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 22),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 2.75),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.5);

  -- Hollow (E05)
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "Eternals" ("Id", "Slug", "AbilityId") values (5, 'hollow', abilityId);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (5, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Hollow', 'The Forest Darkling', 'The memories of an outcast. Hollow prefers the Tower to the living world. This Eternal is aided by her gloomies, strange creatures born of feeling and memory.', 'icons/eternal_E05.png', 'Unscathed', '20% Bonus damage while you have Fortitude', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (5, (select "Id" from "Patches" where "Version" = '0.16c'), 'Hollow', 'The Forest Darkling', 'The memories of an outcast. Hollow prefers the Tower to the living world. This Eternal is aided by her gloomies, strange creatures born of feeling and memory.', 'icons/eternal_E05.png', 'Unscathed', '20% Bonus damage while you have Fortitude', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (5, (select "Id" from "Patches" where "Version" = '0.17.0'), 'Hollow', 'The Forest Darkling', 'The memories of an outcast. Hollow prefers the Tower to the living world. This Eternal is aided by her gloomies, strange creatures born of feeling and memory.', 'icons/eternal_E05.png', 'Unscathed', '20% Bonus damage while you have Fortitude', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (5, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Hollow', 'The Forest Darkling', 'The memories of an outcast. Hollow prefers the Tower to the living world. This Eternal is aided by her gloomies, strange creatures born of feeling and memory.', 'icons/eternal_E05.png', 'Unscathed', '25% Bonus damage while you have Fortitude', true);
  -- Gloomy Swarm
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Gloomy Swarm', 'Release a stream of Gloomies that seek out the closest target within 45 degrees.', 'icons/eternal_E05_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Homing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '8', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19h'), 'Gloomy Swarm', 'Release a stream of Gloomies that seek out the closest target within 45 degrees.', 'icons/eternal_E05_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Homing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '8', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 22);

  -- Karriv (E06)
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "Eternals" ("Id", "Slug", "AbilityId") values (6, 'karriv', abilityId);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (6, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Karriv', 'The Forge', 'The memories of a weaponsmith destined to lead others to ruin. Karriv is a resilient protector. This Eternal excels at defending an area and forcing opponents to fight on his terms.', 'icons/eternal_E06.png', 'Persistent', 'Ability Cooldowns are 20% faster', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (6, (select "Id" from "Patches" where "Version" = '0.19.0.4'), 'Karriv', 'The Forge', 'The memories of a weaponsmith destined to lead others to ruin. Karriv is a resilient protector. This Eternal excels at defending an area and forcing opponents to fight on his terms.', 'icons/eternal_E06.png', 'Persistent', 'Ability Cooldowns are 20% faster', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (6, (select "Id" from "Patches" where "Version" = '0.20e'), 'Karriv', 'The Forge', 'The memories of a weaponsmith destined to lead others to ruin. Karriv is a resilient protector. This Eternal excels at defending an area and forcing opponents to fight on his terms.', 'icons/eternal_E06.png', 'Persistent', 'Ability Cooldowns are 20% faster', true);
  -- Fire Cage
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Fire Cage', 'A stomp attack that damages nearby enemies and summons a collapsing ring of fire.', 'icons/eternal_E06_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Underground Attack'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '30 / 45 + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19h'), 'Fire Cage', 'A stomp attack that damages nearby enemies and summons a collapsing ring of fire.', 'icons/eternal_E06_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Underground Attack'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '30 / 45 + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Fire Cage', 'A stomp attack that damages nearby enemies and summons a collapsing ring of fire.', 'icons/eternal_E06_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Underground Attack'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '30 / 45 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Fire Cage', 'A stomp attack that damages nearby enemies and summons a collapsing ring of fire.', 'icons/eternal_E06_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Searing Damage Over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Underground Attack'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '30 / 45 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 23),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Fire Cage', 'A stomp attack that damages nearby enemies and summons a collapsing ring of fire.', 'icons/eternal_E06_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Searing Damage Over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Underground Attack'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 / 45 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 23),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8);

  -- Leodin (E07)
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "Eternals" ("Id", "Slug", "AbilityId") values (7, 'leodin', abilityId);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (7, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Leodin', 'The Lightbringer', 'The memories of a warrior who had faith in himself. The Lightbringer is a god or a madman. This Eternal can take to the sky, reflect projectiles, and punch through armor with his glint spear.', 'icons/eternal_E07.png', 'Divine', '20% Damage Reduction', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (7, (select "Id" from "Patches" where "Version" = '0.16c'), 'Leodin', 'The Lightbringer', 'The memories of a warrior who had faith in himself. The Lightbringer is a god or a madman. This Eternal can take to the sky, reflect projectiles, and punch through armor with his glint spear.', 'icons/eternal_E07.png', 'Divine', '20% Damage Reduction', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (7, (select "Id" from "Patches" where "Version" = '0.17.0'), 'Leodin', 'The Lightbringer', 'The memories of a warrior who had faith in himself. The Lightbringer is a god or a madman. This Eternal can take to the sky, reflect projectiles, and punch through armor with his glint spear.', 'icons/eternal_E07.png', 'Divine', '20% Damage Reduction', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (7, (select "Id" from "Patches" where "Version" = '0.18.0.1'), 'Leodin', 'The Lightbringer', 'The memories of a warrior who had faith in himself. The Lightbringer is a god or a madman. This Eternal can take to the sky, reflect projectiles, and punch through armor with his glint spear.', 'icons/eternal_E07.png', 'Divine', '20% Damage Reduction', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (7, (select "Id" from "Patches" where "Version" = '0.20e'), 'Leodin', 'The Lightbringer', 'The memories of a warrior who had faith in himself. The Lightbringer is a god or a madman. This Eternal can take to the sky, reflect projectiles, and punch through armor with his glint spear.', 'icons/eternal_E07.png', 'Divine', '20% Damage Reduction', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (7, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Leodin', 'The Lightbringer', 'The memories of a warrior who had faith in himself. The Lightbringer is a god or a madman. This Eternal can take to the sky, reflect projectiles, and punch through armor with his glint spear.', 'icons/eternal_E07.png', 'Divine', '20% Damage Reduction', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (7, (select "Id" from "Patches" where "Version" = '0.21.0f'), 'Leodin', 'The Lightbringer', 'The memories of a warrior who had faith in himself. The Lightbringer is a god or a madman. This Eternal can take to the sky, reflect projectiles, and punch through armor with his glint spear.', 'icons/eternal_E07.png', 'Divine', '20% Damage Reduction', false);
  -- Sky Strike
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Sky Strike', 'Launch into the sky and crash down, stunning enemies on arrival.', 'icons/eternal_E07_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Airborne Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Phased'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '40', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 2);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19h'), 'Sky Strike', 'Launch into the sky and crash down, stunning enemies on arrival.', 'icons/eternal_E07_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Airborne Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Phased'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '40', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 24),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 2);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Sky Strike', 'Launch into the sky and crash down, stunning enemies on arrival.', 'icons/eternal_E07_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Airborne Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Phased'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '40', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 24),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 2);

  -- Rynshi (E08)
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "Eternals" ("Id", "Slug", "AbilityId") values (8, 'rynshi', abilityId);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (8, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Rynshi', 'The Beast', 'The memories of a berserker with blood on his hands. Rynshi knows that the Beast belongs here, with the other monsters. This Eternal stuns and blinds his victims before ripping them apart.', 'icons/eternal_E08.png', 'Relentless', '40% Damage Reduction at 75 Health', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (8, (select "Id" from "Patches" where "Version" = '0.18.0.1'), 'Rynshi', 'The Beast', 'The memories of a berserker with blood on his hands. Rynshi knows that the Beast belongs here, with the other monsters. This Eternal stuns and blinds his victims before ripping them apart.', 'icons/eternal_E08.png', 'Relentless', '40% Damage Reduction at 100 Health', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (8, (select "Id" from "Patches" where "Version" = '0.19.0.2'), 'Rynshi', 'The Beast', 'The memories of a berserker with blood on his hands. Rynshi knows that the Beast belongs here, with the other monsters. This Eternal stuns and blinds his victims before ripping them apart.', 'icons/eternal_E08.png', 'Relentless', '40% Damage Reduction at 100 Health', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (8, (select "Id" from "Patches" where "Version" = '0.20a'), 'Rynshi', 'The Beast', 'The memories of a berserker with blood on his hands. Rynshi knows that the Beast belongs here, with the other monsters. This Eternal stuns and blinds his victims before ripping them apart.', 'icons/eternal_E08.png', 'Relentless', '40% Damage Reduction at 100 Health', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (8, (select "Id" from "Patches" where "Version" = '0.20e'), 'Rynshi', 'The Beast', 'The memories of a berserker with blood on his hands. Rynshi knows that the Beast belongs here, with the other monsters. This Eternal stuns and blinds his victims before ripping them apart.', 'icons/eternal_E08.png', 'Relentless', '40% Damage Reduction at 100 Health', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (8, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Rynshi', 'The Beast', 'The memories of a berserker with blood on his hands. Rynshi knows that the Beast belongs here, with the other monsters. This Eternal stuns and blinds his victims before ripping them apart.', 'icons/eternal_E08.png', 'Relentless', '40% Damage Reduction at 100 total HP', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (8, (select "Id" from "Patches" where "Version" = '0.22.0'), 'Rynshi', 'The Beast', 'The memories of a berserker with blood on his hands. Rynshi knows that the Beast belongs here, with the other monsters. This Eternal stuns and blinds his victims before ripping them apart.', 'icons/eternal_E08.png', 'Relentless', '40% Damage Reduction at 150 total HP', true);
  -- Rampage
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Rampage', 'Enter a frenzied state. Ability Cooldowns are reset on cast and then reduced. Move faster. Become Steadfast.', 'icons/eternal_E08_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Movement Increase'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cooldown Reduction'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Steadfast'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Increase'), 40);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Rampage', 'Enter a frenzied state. Ability Cooldowns are reset on cast and then reduced. Move faster. Become Steadfast.', 'icons/eternal_E08_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Movement Increase'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Reset'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cooldown Reduction'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Steadfast'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Increase'), 40);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.23.0a'), 'Rampage', 'Enter a frenzied state. Ability Cooldowns are reset on cast and then reduced. Move faster. Become Steadfast.', 'icons/eternal_E08_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Movement Increase'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Reset'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Increase'), 40);

  -- Vaton (E09)
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "Eternals" ("Id", "Slug", "AbilityId") values (9, 'vaton', abilityId);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (9, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Vaton', 'The Charlatan', 'The memories of a snake in the grass. Vaton is a villain who hunts tyrants. This Eternal tricks his opponents into defeating themselves.', 'icons/eternal_E09.png', 'Malleable', 'Increase Healing from your Items and Abilities by 50%', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (9, (select "Id" from "Patches" where "Version" = '0.16c'), 'Vaton', 'The Charlatan', 'The memories of a snake in the grass. Vaton is a villain who hunts tyrants. This Eternal tricks his opponents into defeating themselves.', 'icons/eternal_E09.png', 'Malleable', 'Increase Healing from your Items and Abilities by 50%', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (9, (select "Id" from "Patches" where "Version" = '0.18.0.1'), 'Vaton', 'The Charlatan', 'The memories of a snake in the grass. Vaton is a villain who hunts tyrants. This Eternal tricks his opponents into defeating themselves.', 'icons/eternal_E09.png', 'Malleable', 'Increase Healing from your Items and Abilities by 50%', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (9, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Vaton', 'The Charlatan', 'The memories of a snake in the grass. Vaton is a villain who hunts tyrants. This Eternal tricks his opponents into defeating themselves.', 'icons/eternal_E09.png', 'Malleable', 'Increase Healing from your Items and Abilities by 50%', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (9, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Vaton', 'The Charlatan', 'The memories of a snake in the grass. Vaton is a villain who hunts tyrants. This Eternal tricks his opponents into defeating themselves.', 'icons/eternal_E09.png', 'Malleable', 'Increase Healing from your Items and Abilities by 50%', true);
  -- Disquieting Metamorphosis
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Disquieting Metamorphosis', 'Explode into crystal fragments, damaging nearby enemies.', 'icons/eternal_E09_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Lifesteal'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Phased'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '45', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 2);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19h'), 'Disquieting Metamorphosis', 'Explode into crystal fragments, damaging nearby enemies.', 'icons/eternal_E09_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Lifesteal'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Phased'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '40', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 26),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 2);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Disquieting Metamorphosis', 'Explode into crystal fragments, damaging nearby enemies.', 'icons/eternal_E09_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Lifesteal'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Phased'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '40', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 22),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 2);

  -- Grimwold (E10)
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "Eternals" ("Id", "Slug", "AbilityId") values (10, 'grimwold', abilityId);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (10, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Grimwold', 'The Scientist', 'The memories of a genius and a fool. Grimwold uses his mastery of science to dictate the flow of battle. This Eternal uses turrets, teleporters, and barriers, littering the battlefield with deadly inventions.', 'icons/eternal_E10.png', 'Galvanized', 'Fortitude and Health Regenerate if you have not received or dealt damage in the past 3 seconds', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (10, (select "Id" from "Patches" where "Version" = '0.19.0.2'), 'Grimwold', 'The Scientist', 'The memories of a genius and a fool. Grimwold uses his mastery of science to dictate the flow of battle. This Eternal uses turrets, teleporters, and barriers, littering the battlefield with deadly inventions.', 'icons/eternal_E10.png', 'Galvanized', 'Fortitude and Health Regenerate if you have not received or dealt damage in the past 3 seconds', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (10, (select "Id" from "Patches" where "Version" = '0.19.0.4'), 'Grimwold', 'The Scientist', 'The memories of a genius and a fool. Grimwold uses his mastery of science to dictate the flow of battle. This Eternal uses turrets, teleporters, and barriers, littering the battlefield with deadly inventions.', 'icons/eternal_E10.png', 'Galvanized', 'Fortitude and Health Regenerate if you have not received or dealt damage in the past 3 seconds', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (10, (select "Id" from "Patches" where "Version" = '0.19.0.5'), 'Grimwold', 'The Scientist', 'The memories of a genius and a fool. Grimwold uses his mastery of science to dictate the flow of battle. This Eternal uses turrets, teleporters, and barriers, littering the battlefield with deadly inventions.', 'icons/eternal_E10.png', 'Galvanized', 'Fortitude and Health Regenerate if you have not received or dealt damage in the past 3 seconds', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (10, (select "Id" from "Patches" where "Version" = '0.20a'), 'Grimwold', 'The Scientist', 'The memories of a genius and a fool. Grimwold uses his mastery of science to dictate the flow of battle. This Eternal uses turrets, teleporters, and barriers, littering the battlefield with deadly inventions.', 'icons/eternal_E10.png', 'Galvanized', 'Fortitude and Health Regenerate if you have not received or dealt damage in the past 3 seconds', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (10, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Grimwold', 'The Scientist', 'The memories of a genius and a fool. Grimwold uses his mastery of science to dictate the flow of battle. This Eternal uses turrets, teleporters, and barriers, littering the battlefield with deadly inventions.', 'icons/eternal_E10.png', 'Galvanized', 'Fortitude and Health Regenerate if you have not received or dealt damage in the past 3 seconds', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (10, (select "Id" from "Patches" where "Version" = '0.21.0f'), 'Grimwold', 'The Scientist', 'The memories of a genius and a fool. Grimwold uses his mastery of science to dictate the flow of battle. This Eternal uses turrets, teleporters, and barriers, littering the battlefield with deadly inventions.', 'icons/eternal_E10.png', 'Galvanized', 'Fortitude and Health Regenerate if you have not received or dealt damage in the past 3 seconds', true);
  -- Magnetic Field
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Magnetic Field', 'Create a magnetic field that increases the movement speed of teammates and slows enemies.', 'icons/eternal_E10_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Movement Increase'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Increase'), 50);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19h'), 'Magnetic Field', 'Create a magnetic field that increases the movement speed of teammates and slows enemies.', 'icons/eternal_E10_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Movement Increase'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 24),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Increase'), 50);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Magnetic Field', 'Create a magnetic field that increases the movement speed of teammates and slows enemies.', 'icons/eternal_E10_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Movement Increase'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 24),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Increase'), 50);

  -- Tsu'bo (E13)
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "Eternals" ("Id", "Slug", "AbilityId") values (13, 'tsubo', abilityId);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (13, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Tsu''bo', 'The Stray', 'The memories of a stray from the old world. Tsu''bo is the last of his kind. This Eternal is a pack hunter that remembers his hound and runs alongside him.', 'icons/eternal_E13.png', 'Endling', 'Deal 70% more damage at 75 Health', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (13, (select "Id" from "Patches" where "Version" = '0.18.0.1'), 'Tsu''bo', 'The Stray', 'The memories of a stray from the old world. Tsu''bo is the last of his kind. This Eternal is a pack hunter that remembers his hound and runs alongside him.', 'icons/eternal_E13.png', 'Endling', 'Deal 70% more damage at 100 Health', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (13, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Tsu''bo', 'The Stray', 'The memories of a stray from the old world. Tsu''bo is the last of his kind. This Eternal is a pack hunter that remembers his hound and runs alongside him.', 'icons/eternal_E13.png', 'Endling', 'Deal 70% more damage at 100 total HP', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (13, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Tsu''bo', 'The Stray', 'The memories of a stray from the old world. Tsu''bo is the last of his kind. This Eternal is a pack hunter that remembers his hound and runs alongside him.', 'icons/eternal_E13.png', 'Endling', 'Deal 70% more damage at 100 total HP', false);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (13, (select "Id" from "Patches" where "Version" = '0.21.0f'), 'Tsu''bo', 'The Stray', 'The memories of a stray from the old world. Tsu''bo is the last of his kind. This Eternal is a pack hunter that remembers his hound and runs alongside him.', 'icons/eternal_E13.png', 'Endling', 'Deal 70% more damage at 100 total HP', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (13, (select "Id" from "Patches" where "Version" = '0.22.0'), 'Tsu''bo', 'The Stray', 'The memories of a stray from the old world. Tsu''bo is the last of his kind. This Eternal is a pack hunter that remembers his hound and runs alongside him.', 'icons/eternal_E13.png', 'Endling', 'Deal 50% more damage at 150 total HP', true);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (13, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Tsu''bo', 'The Stray', 'The memories of a stray from the old world. Tsu''bo is the last of his kind. This Eternal is a pack hunter that remembers his hound and runs alongside him.', 'icons/eternal_E13.png', 'Endling', 'Deal 50% more damage at 150 total HP', false);
  -- Cull the Herd
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Cull the Herd', 'A primal scream that lacerates enemies, causing them to bleed. Scream damage is multiplied based on the number of enemies hit (max 3).', 'icons/eternal_E13_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 + 10 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 7);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19h'), 'Cull the Herd', 'A primal scream that lacerates enemies, causing them to bleed. Scream damage is multiplied based on the number of enemies hit (max 3).', 'icons/eternal_E13_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 + 10 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 22),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 7);

  -- Penelope (E14)
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "Eternals" ("Id", "Slug", "AbilityId") values (14, 'penelope', abilityId);
  insert into "EternalVersions" ("EternalId", "PatchId", "Name", "Title", "Description", "IconPath", "SetBonusName", "SetBonusDescription", "IsActive")
    values (14, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Penelope', 'The Porcelain Girl', 'The memories of a young woman who was told she was fragile. Penelope is built by lies. This Eternal fires crystalline shards that detonate in brilliant displays of glittering light.', 'icons/eternal_E14.png', 'Youthful', 'Gain two extra endurance pips', true);
  -- Look How I Shine
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Look How I Shine', 'A wave of shattered pieces that passes through enemies and deals crushing damage.', 'icons/eternal_E14_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '80', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20);

  -- Barrage Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('barrage-amulet', 'item_E00_amulet_barrage', 'Amulet', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Barrage Amulet', 'Launch a damaging cascade of projectiles.', 'The sky opens. The rain falls in sheets.', 'icons/item_E00_amulet_barrage.png', 1, true);
  -- Barrage
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Barrage', 'A cascade of projectiles that deal damage in a straight line.', 'icons/item_E00_amulet_barrage_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Airborne Attack'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '40', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 0.5);

  -- Invulnerable Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('invulnerable-amulet', 'item_E00_amulet_shield', 'Amulet', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Invulnerable Amulet', 'Become immune to damage for a short time.', 'You are so young and alive. Nothing can hurt you.', 'icons/item_E00_amulet_shield.png', 1, true);
  -- Invulnerable
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Invulnerable', 'Become immune to damage.', 'icons/item_E00_amulet_shield_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Invulnerable'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 2);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Invulnerable', 'Become immune to damage.', 'icons/item_E00_amulet_shield_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Invulnerable'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 1.5);

  -- Cluster Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('cluster-amulet', 'item_e00_amulet_cluster', 'Amulet', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Cluster Amulet', 'Drop 3 explosive caltrops.', 'A bag is emptied. Bits scatter. The sudden stench of white hot heat.', 'icons/item_e00_amulet_cluster.png', 1, true);
  -- Clusterbomb
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Clusterbomb', 'Explosive orbs that form a triangle and then detonate.', 'icons/item_e00_amulet_cluster_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Clusterbomb', 'Explosive orbs that form a triangle and then detonate.', 'icons/item_e00_amulet_cluster_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12);

  -- Coelacanth (not in game)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('coelacanth', 'item_E00_amulet_fish', 'Amulet', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Coelacanth', 'What is this strange item...?', null, 'icons/item_E00_amulet_fish.png', 1, false);
  -- Be the Fish
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Be the Fish', 'Transform yourself into a vicious creature of the sea - Take no damage in this state. Splash to victory.', 'icons/item_E00_amulet_fish_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10);

  -- Slide Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('slide-amulet', 'item_E00_amulet_slide', 'Amulet', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Slide Amulet', 'Slide along the ground without interrupting sprinting.', 'A rush of adrenaline. Get up. Keep moving.', 'icons/item_E00_amulet_slide.png', 1, true);
  -- Slide
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Slide', 'Slide along the ground. Pass beneath projectiles. This ability does not interrupt sprinting.', 'icons/item_E00_amulet_slide_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Distance'), 7);

  -- Healing Mist (not in game)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('healing-mist', 'item_consumable_healing_mist', 'Consumable', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.17.0'), 'Healing Mist', 'A ranged consumable that heals Health and Fortitude in a targeted area. Heal yourself on success.', null, 'icons/item_consumable_healing_mist.png', 3, true);
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Healing Mist', 'A ranged consumable that heals Health and Fortitude in a targeted area. Heal yourself on success.', null, 'icons/item_consumable_healing_mist.png', 4, true);
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.20e'), 'Healing Mist', 'A ranged consumable that heals Health and Fortitude in a targeted area. Heal yourself on success.', null, 'icons/item_consumable_healing_mist.png', 4, false);
  -- Healing Mist
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.17.0'), 'Healing Mist', 'A ranged consumable that heals Health and Fortitude. Caster will be also healed upon successfully healing allies.', 'icons/item_consumable_healing_mist_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 5);

  -- Healing Mist Bundle (not in game)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('healing-mist-bundle', 'item_consumable_healing_mist_bundle', 'Consumable', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Healing Mist Bundle', 'A ranged consumable that heals Health and Fortitude in a targeted area. Heal yourself on success.', null, 'icons/item_consumable_healing_mist_bundle.png', 4, false);
  -- Healing Mist
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Healing Mist', 'A ranged consumable that heals Health and Fortitude. Caster will be also healed upon successfully healing allies.', 'icons/item_consumable_healing_mist_bundle_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 5);

  -- Healing Ward
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('healing-ward', 'item_consumable_healing_ward', 'Consumable', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Healing Ward', 'A destructible ward that heals Health and Fortitude over time in a small Area of Effect.', null, 'icons/item_consumable_healing_ward.png', 4, true);
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Healing Ward', 'A destructible ward that heals Health and Fortitude over time in a small Area of Effect.', null, 'icons/item_consumable_healing_ward.png', 3, true);
  -- Healing Ward
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Healing Ward', 'A destructible ward that heals Health and Fortitude over time in a small Area of Effect.', 'icons/item_consumable_healing_ward_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 100),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 30);

  -- Healing Ward Bundle (not in game)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('healing-ward-bundle', 'item_consumable_healing_ward_bundle', 'Consumable', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Healing Ward Bundle', 'A destructible ward that heals Health and Fortitude over time in a small Area of Effect.', null, 'icons/item_consumable_healing_ward_bundle.png', 3, false);
  -- Healing Ward
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Healing Ward', 'A destructible ward that heals Health and Fortitude over time in a small Area of Effect.', 'icons/item_consumable_healing_ward_bundle_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 100),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 30);

  -- Health Potion
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('health-potion', 'item_consumable_essence_shard', 'Consumable', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Health Potion', 'A potion that restores 125 Health.', null, 'icons/item_consumable_essence_shard.png', 3, true);
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Health Potion', 'A potion that restores 125 Health.', null, 'icons/item_consumable_essence_shard.png', 4, true);
  -- Heal
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Heal', 'A potion that restores 125 Health.', 'icons/item_consumable_essence_shard_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 150);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Heal', 'A potion that restores 125 Health.', 'icons/item_consumable_essence_shard_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 125);

  -- Essence Shard Bundle (not in game)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('essence-shard-bundle', 'item_consumable_essence_shard_bundle', 'Consumable', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Essence Shard Bundle', 'A potion that restores 125 Health.', null, 'icons/item_consumable_essence_shard_bundle.png', 4, false);
  -- Heal
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Heal', 'A potion that restores 125 Health.', 'icons/item_consumable_essence_shard_bundle_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;

  -- Fortitude Shard
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('fortitude-shard', 'item_consumable_armor_shard', 'Consumable', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Fortitude Shard', 'A shard that restores 50 Fortitude.', null, 'icons/item_consumable_armor_shard.png', 4, true);
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Fortitude Shard', 'A shard that restores 50 Fortitude.', null, 'icons/item_consumable_armor_shard.png', 5, true);
  -- Mend
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Mend', 'A shard that restores 50 Fortitude.', 'icons/item_consumable_armor_shard_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;

  -- Fortitude Shard Bundle (not in game)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('fortitude-shard-bundle', 'item_consumable_armor_shard_bundle', 'Consumable', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Fortitude Shard Bundle', 'A shard that restores 50 Fortitude.', null, 'icons/item_consumable_armor_shard_bundle.png', 5, false);
  -- Mend
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Mend', 'A shard that restores 50 Fortitude.', 'icons/item_consumable_armor_shard_bundle_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;

  -- Elusive Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('elusive-crown', 'item_E00_crown_anticc', 'Crown', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Elusive Crown', 'Become steadfast (immune to slows, stuns, roots, and displacement) and gain a speed buff for 3 seconds.', 'Look here! The fastest one there is.', 'icons/item_E00_crown_anticc.png', 1, true);
  -- Elusive
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Elusive', 'Become Steadfast and increase movement speed.', 'icons/item_E00_crown_anticc_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Steadfast'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Movement Increase'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Elusive', 'Become Steadfast and increase movement speed.', 'icons/item_E00_crown_anticc_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Steadfast'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Movement Increase'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Breakout'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3);

  -- Vitality Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('vitality-crown', 'item_E00_crown_essence', 'Crown', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Vitality Crown', 'Regain 75 Health over 3 seconds.', 'The first memory. What it means to endure.', 'icons/item_E00_crown_essence.png', 1, true);
  -- Regenerate
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Regenerate', 'Recover your Health over time. Damage does not interrupt recovery.', 'icons/item_E00_crown_essence_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Heal'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 75);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19.0.5'), 'Regenerate', 'Recover your Health over time. Damage does not interrupt recovery.', 'icons/item_E00_crown_essence_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Heal'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 100);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19.0.6'), 'Regenerate', 'Recover your Health over time. Damage does not interrupt recovery.', 'icons/item_E00_crown_essence_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Heal'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 75);

  -- Resilience Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('resilience-crown', 'item_E00_crown_dmg_reduction', 'Crown', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Resilience Crown', 'Temporarily reduce incoming damage.', 'They stood at the fore. Ankle deep in the mud.', 'icons/item_E00_crown_dmg_reduction.png', 1, true);
  -- Resilience
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Resilience', 'Reduce incoming damage.', 'icons/item_E00_crown_dmg_reduction_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage Mitigation'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Mitigation'), 70);

  -- Fortitude Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('fortitude-crown', 'item_E00_crown_fortitude', 'Crown', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Fortitude Crown', 'Repair 2 Fortitude over 4 seconds.', 'The sound of branches stretching in the wind. Skin knots and hardens like bark.', 'icons/item_E00_crown_fortitude.png', 1, true);
  -- Repair
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Repair', 'Recover your Fortitude over time. Damage will interrupt recovery.', 'icons/item_E00_crown_fortitude_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Heal'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 1);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Repair', 'Recover your Fortitude over time. Damage will interrupt recovery.', 'icons/item_E00_crown_fortitude_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Heal'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 1);

  -- Reset Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('reset-crown', 'item_E00_crown_reset_cooldowns', 'Crown', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Reset Crown', 'Refresh weapon abilities and Endurance.', 'The cycle repeats. Again and again. It has to.', 'icons/item_E00_crown_reset_cooldowns.png', 1, true);
  -- Reset
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Reset', 'Refresh the cooldowns of Weapon Abilities, Stamina, and Endurance.', 'icons/item_E00_crown_reset_cooldowns_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Reset'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14);

  -- Dual Axes
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('dual-axes', 'item_E00_axes', 'Weapon', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Dual Axes', null, 'They are in my way. They are all in my way. Why are they all in my way?', 'icons/item_E00_axes.png', 1, true);
  -- Axe Combo
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Axe Combo', 'Light-footed swings.', 'icons/item_E00_axes_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '18 / 18 / 18 / 18', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Axe Combo', 'Light-footed swings.', 'icons/item_E00_axes_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '19 / 19 / 21 / 21', null) returning "Id" into levelId;
  -- Bull Rush
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Bull Rush', 'Barrel forward, dealing damage and knocking back enemies in your path.', 'icons/item_E00_axes_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Steadfast'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Displacement'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Distance'), 12.5);

  -- Bashing Shield
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('bashing-shield', 'item_E00_bashing_shield', 'Weapon', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Bashing Shield', null, 'Clang! The force of the blow sends a dull ache up to your shoulder. It spirals in on itself. Hold.', 'icons/item_E00_bashing_shield.png', 1, true);
  -- Bashing Combo
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Bashing Combo', 'Smashing strikes.', 'icons/item_E00_bashing_shield_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25 / 25 / 28', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Bashing Combo', 'Smashing strikes.', 'icons/item_E00_bashing_shield_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '24 / 24 / 28', null) returning "Id" into levelId;
  -- Block & Bash
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Block & Bash', 'Raise your shield to block damage. Attack while blocking to bash. Blocking or bashing degrades shield HP.', 'icons/item_E00_bashing_shield_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Block'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Displacement'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Durability'), 300);

  -- Great Sword
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('great-sword', 'item_E00_greatsword', 'Weapon', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Great Sword', null, 'Heave! Shift your hips and let the motion carry you down. You are stronger than you remember.', 'icons/item_E00_greatsword.png', 1, true);
  -- Heavy Combo
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Heavy Combo', 'Heavy swings that crush Fortitude.', 'icons/item_E00_greatsword_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '32 / 32', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19i'), 'Heavy Combo', 'Heavy swings that crush Fortitude.', 'icons/item_E00_greatsword_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '32 / 32', null) returning "Id" into levelId;
  -- Charging Slam
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Charging Slam', 'Rush forward and slam down with a crushing blow.', 'icons/item_E00_greatsword_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Charged Attack'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '40-60', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13);

  -- Bow
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('bow', 'item_E00_longbow', 'Weapon', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Bow', null, 'Aim without thinking. The arrow flies free. The world goes quiet.', 'icons/item_E00_longbow.png', 1, true);
  -- Bow Shot
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Bow Shot', 'Ranged attack. Fire a single arrow.', 'icons/item_E00_longbow_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Single-Shot'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '22', null) returning "Id" into levelId;
  -- Wave Shot
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Wave Shot', 'Fire a wave of force that hits every target in its path.', 'icons/item_E00_longbow_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12);

  -- Shurikens
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('shurikens', 'item_E00_shuriken', 'Weapon', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Shurikens', null, 'Steel cuts through the night. Little shards of danger interrupting the quiet.', 'icons/item_E00_shuriken.png', 1, true);
  -- Rapid Fire
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Rapid Fire', 'Ranged attack. Throw a spinning projectile.', 'icons/item_E00_shuriken_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Continuous-Shot'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '17', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.5);
  -- Snare Toss
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Snare Toss', 'Throw two merged shurikens that slow your target.', 'icons/item_E00_shuriken_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50);

  -- Scimitar
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('scimitar', 'item_E00_longsword', 'Weapon', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Scimitar', null, 'Cutting. Slicing. Swaying. You are a cat. They are dogs.', 'icons/item_E00_longsword.png', 1, true);
  -- Sweeping Strikes
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Sweeping Strikes', 'Light-footed slashes.', 'icons/item_E00_longsword_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 / 20 / 20 / 20', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Sweeping Strikes', 'Light-footed slashes.', 'icons/item_E00_longsword_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '17 / 20 / 20 / 22', null) returning "Id" into levelId;
  -- Whirling Slash
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Whirling Slash', 'A forward spinning attack that exhausts your target.', 'icons/item_E00_longsword_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exhaust'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 2);

  -- Petal Dance Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('petal-dance-amulet', 'item_E01_amulet_regrowth', 'Amulet', 1) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Petal Dance Amulet', null, 'Applause. A cascade of petals. A waterfall of adoration. This is what it means to be alive.', 'icons/item_E01_amulet_regrowth_lvl1.png', 1, true);
  -- Petal Dance
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Petal Dance', 'Heals you and your teammates over time.', 'icons/item_E01_amulet_regrowth_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Heal'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Channeled Ability'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Healing amount increased to 75') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.5);

  -- Dancing Blade
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('dancing-blade', 'item_E01_blade', 'Weapon', 1) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Dancing Blade', null, 'They do not love you. They have never met you. They see what they want to see.', 'icons/item_E01_blade_lvl1.png', 1, true);
  -- Slashing Variation
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Slashing Variation', 'Light-footed slashes. Final slash is a spin attack that hits twice.', 'icons/item_E01_blade_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '15 / 15 / 10+10', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '15 / 15 / 10+10', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '15 / 15 / 10+10', null) returning "Id" into levelId;
  -- Twisting Thorn
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Twisting Thorn', 'A lunging stab that Pierces your target.', 'icons/item_E01_blade_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Piercing'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Reset on Kill'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '10/45', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '10/45', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '10/45', 'Eliminations reset cooldown') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1.5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Twisting Thorn', 'A lunging stab that Pierces your target.', 'icons/item_E01_blade_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Piercing'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Reset on Kill'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '10/40', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '10/40', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '10/40', 'Eliminations reset cooldown') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1.5);

  -- Vanish Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('vanish-crown', 'item_E01_crown_phasedash', 'Crown', 1) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Vanish Crown', null, 'In the spotlight, she dances. Her clothes itch. A body sits in a wooden chair. Why can''t she move?', 'icons/item_E01_crown_phasedash_lvl1.png', 1, true);
  -- Vanish
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Vanish', 'Transform into an invulnerable fast-moving orb that is invisible to enemies.', 'icons/item_E01_crown_phasedash_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Phased'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Movement Increase'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Invisible'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Invulnerable'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'When leaving Vanish, you are invulnerable to damage for 1 second') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 1.5);

  -- Throwing Knives
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('throwing-knives', 'item_E01_knives', 'Weapon', 1) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Throwing Knives', null, 'You glide across the boards. They creak. The music drowns your imperfections out.', 'icons/item_E01_knives_lvl1.png', 1, true);
  -- Pirouette Throw
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Pirouette Throw', 'Ranged attack. Fling a knife every rotation.', 'icons/item_E01_knives_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Continuous-Shot'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '14', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '14', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '9 / 9', 'Pirouette flings 2 knives every rotation') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  -- Blade Barrier
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Blade Barrier', 'Surround yourself with knives. Each blade damages on impact.', 'icons/item_E01_knives_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Aura'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '5', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 12);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '5', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 12);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '5', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 12);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Blade Barrier', 'Surround yourself with knives. Each blade damages on impact.', 'icons/item_E01_knives_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Aura'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '6', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 12);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '6', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 12);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '6', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 12);

  -- North Wind Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('north-wind-amulet', 'item_E02_amulet_icybreath', 'Amulet', 2) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'North Wind Amulet', null, 'Cold cuts through the gloves. Lack of feeling becomes heat in your fingers. Dangerous to be this numb.', 'icons/item_E02_amulet_icybreath_lvl1.png', 1, true);
  -- Northern Wind
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Northern Wind', 'An aura that slows the movement of enemies.', 'icons/item_E02_amulet_icybreath_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Aura'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Aura size increased') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 1);

  -- Frost Armor Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('frost-armor-crown', 'item_E02_crown_frost_armor', 'Crown', 2) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Frost Armor Crown', null, 'Lonely child in a cave. The smell of wet fur. Teeth won''t stop chattering. It is dark. Keep fighting.', 'icons/item_E02_crown_frost_armor_lvl1.png', 1, true);
  -- Frost Armor
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Frost Armor', 'Grants an additional Health bar that negates Piercing and Crushing damage.', 'icons/item_E02_crown_frost_armor_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Armor'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Channeled Ability'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Negates Piercing'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Negates Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Durability'), 100),
    (levelId, (select "Id" from "Stats" where "Name" = 'Cast Time'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Durability'), 100),
    (levelId, (select "Id" from "Stats" where "Name" = 'Cast Time'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Frost Armor Channels 25% faster') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Durability'), 100),
    (levelId, (select "Id" from "Stats" where "Name" = 'Cast Time'), 2.25);

  -- Icebreaker Mace
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('icebreaker-mace', 'item_E02_mace', 'Weapon', 2) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Icebreaker Mace', null, 'Panic. The children are screaming. Crunch of ice and thunder of hooves. They are begging you to save them.', 'icons/item_E02_mace_lvl1.png', 1, true);
  -- Callous Swipes
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Callous Swipes', 'Heavy swings that crush Fortitude.', 'icons/item_E02_mace_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '26 / 26', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '26 / 26', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '26 / 26', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Callous Swipes', 'Heavy swings that crush Fortitude.', 'icons/item_E02_mace_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '28 / 28', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '28 / 28', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '28 / 28', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Callous Swipes', 'Heavy swings that crush Fortitude.', 'icons/item_E02_mace_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '26 / 26', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '26 / 26', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '26 / 26', null) returning "Id" into levelId;
  -- Icebreaker
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Icebreaker', 'A cone of ice that slows and damages enemies.', 'icons/item_E02_mace_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cone Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Root'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '28', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 11.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '28', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 11.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '28', 'Enemies in the center of the cone are rooted in place for 1.5 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 11.5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Icebreaker', 'A cone of ice that slows and damages enemies.', 'icons/item_E02_mace_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cone Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Root'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '28', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 11.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '28', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 11.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '28', 'Enemies in the center of the cone are rooted in place for 2 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 11.5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Icebreaker', 'A cone of ice that slows and damages enemies.', 'icons/item_E02_mace_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cone Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Root'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '28', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 11.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '28', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 11.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '28', 'Enemies in the center of the cone are rooted in place for 1.5 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 11.5);

  -- Sword "Caretaker"
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('sword-caretaker', 'item_E02_sword', 'Weapon', 2) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Sword "Caretaker"', null, 'A king who never smiles. This man is not your father.  He asks you to protect them. Makes you believe.', 'icons/item_E02_sword_lvl1.png', 1, true);
  -- Pragmatic Slashes
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Pragmatic Slashes', 'Final slash has extended range and slows the target.', 'icons/item_E02_sword_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 / 20 / 23', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20 / 20 / 23', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20 / 20 / 23', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.18.0.3'), 'Pragmatic Slashes', 'Final slash has extended range and slows the target.', 'icons/item_E02_sword_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 / 20 / 23', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 0.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20 / 20 / 23', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 0.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20 / 20 / 23', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 0.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Pragmatic Slashes', 'Final slash has extended range and slows the target.', 'icons/item_E02_sword_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 / 20 / 23', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 1),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20 / 20 / 23', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 1),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20 / 20 / 23', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 1),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50);
  -- Krurian Handshake
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Krurian Handshake', 'Thrust forward and Pierce your target.', 'icons/item_E02_sword_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Piercing'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Freeze'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '50', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 8);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '50', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 8);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '50', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 10);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.18.0.1'), 'Krurian Handshake', 'Thrust forward and Pierce your target.', 'icons/item_E02_sword_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Piercing'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Freeze'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '50', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 10);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '50', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 10);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '50', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 10);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Krurian Handshake', 'Thrust forward and Pierce your target.', 'icons/item_E02_sword_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Piercing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '50', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 8);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '50', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 8);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '50', 'Charge distance increased by 2m') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 10);

  -- Suffering Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('suffering-amulet', 'item_E03_amulet_suffering', 'Amulet', 3) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Suffering Amulet', null, 'Board up the windows, little light. No one will hurt you ever again.', 'icons/item_E03_amulet_suffering_lvl1.png', 1, true);
  -- More the Merrier
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'More the Merrier', 'Increase your damage based on the number of nearby enemies.', 'icons/item_E03_amulet_suffering_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Aura'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage Increase'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Increase'), 15);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Increase'), 15);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Damage Amplification increased to 20% per nearby enemy') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Increase'), 20);

  -- Pulling Claws
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('pulling-claws', 'item_E03_pulling_claws', 'Weapon', 3) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Pulling Claws', null, 'The critics hated it. Hated you. You are repulsive, darling. Disappointment made tangible.', 'icons/item_E03_pulling_claws_lvl1.png', 1, true);
  -- Scratch and Shred
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Scratch and Shred', 'Light-footed slashes.', 'icons/item_E03_pulling_claws_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '8 / 8 / 16 / 16 / 18', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '8 / 8 / 16 / 16 / 18', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '8 / 8 / 16 / 16 / 18', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20b'), 'Scratch and Shred', 'Light-footed slashes.', 'icons/item_E03_pulling_claws_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '16 / 16 / 16 / 18', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '16 / 16 / 16 / 18', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '16 / 16 / 16 / 18', null) returning "Id" into levelId;
  -- Irresistible Pull
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Irresistible Pull', 'Launch both claws towards a target and pull them back to you.', 'icons/item_E03_pulling_claws_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exhaust'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Reset on Kill'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20', 'Eliminations reset cooldown') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5);

  -- Outburst Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('outburst-crown', 'item_E03_crown_push', 'Crown', 3) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Outburst Crown', null, 'Uneven footsteps skitter-scatter-clomp down the hall. A terrifying laugh. She sees you. Run.', 'icons/item_E03_crown_push_lvl1.png', 1, true);
  -- Creative Outburst
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Creative Outburst', 'A shriek that pushes enemies away.', 'icons/item_E03_crown_push_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Displacement'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exhaust'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '15', 'Outburst Radius increased') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19.0.2'), 'Creative Outburst', 'A shriek that pushes enemies away.', 'icons/item_E03_crown_push_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Displacement'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exhaust'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '15', 'Outburst Radius increased') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Creative Outburst', 'A shriek that pushes enemies away.', 'icons/item_E03_crown_push_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Displacement'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exhaust'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20', 'Outburst Radius increased') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Creative Outburst', 'A shriek that pushes enemies away.', 'icons/item_E03_crown_push_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Displacement'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exhaust'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Breakout'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20', 'Outburst Radius increased') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Exhaust Duration'), 1.5);

  -- Lunging Hook
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('lunging-hook', 'item_E03_lunging_hook', 'Weapon', 3) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Lunging Hook', null, 'The critics loved it. Loved you. You are happy. Alive. You would die to live like this.', 'icons/item_E03_lunging_hook_lvl1.png', 1, true);
  -- Thin Skinned Thrash
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Thin Skinned Thrash', 'Final swing is a spin attack that hits twice.', 'icons/item_E03_lunging_hook_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '10 / 10 / 12+12', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '10 / 10 / 12+12', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '10 / 10 / 12+12', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.18.0.1'), 'Thin Skinned Thrash', 'Final swing is a spin attack that hits twice.', 'icons/item_E03_lunging_hook_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '12 / 12 / 14+14', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '12 / 12 / 14+14', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '12 / 12 / 14+14', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Thin Skinned Thrash', 'Final swing is a spin attack that hits twice.', 'icons/item_E03_lunging_hook_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '14 / 14 / 12+12', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '14 / 14 / 12+12', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '14 / 14 / 12+12', null) returning "Id" into levelId;
  -- Startling Lunge
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Startling Lunge', 'Throw a hook at an enemy or object, pulling yourself towards them.', 'icons/item_E03_lunging_hook_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Invulnerable'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '25', 'After a successful lunge, you are invulnerable to damage for 1 second') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Startling Lunge', 'Throw a hook at an enemy or object, pulling yourself towards them.', 'icons/item_E03_lunging_hook_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Invulnerable'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '25', 'After a successful lunge, you are invulnerable to damage for 1 second') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5);

  -- Stalking Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('stalking-amulet', 'item_E04_amulet_stealth', 'Amulet', 4) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Stalking Amulet', null, 'Gold clicks-clacks in the pouch on your hip. Head in a bag. Earn your way. Busy, busy, busy. Click-clack.', 'icons/item_E04_amulet_stealth_lvl1.png', 1, true);
  -- Stalking
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Stalking', 'Become Stealthed and gain movement speed. After a brief period your damage is increased.', 'icons/item_E04_amulet_stealth_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage Increase'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stealthed'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Reset on Kill'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Increase'), 30),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Increase'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Increase'), 30),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Increase'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Eliminations reset cooldown') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Increase'), 30),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Increase'), 50);

  -- Talonflight Crossbow
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('talonflight-crossbow', 'item_E04_crossbow', 'Weapon', 4) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Talonflight Crossbow', null, 'Shoulder hurts. You are too young and it is too heavy. Load another bolt. Go again. Use the hurt. Hurt can be a weapon.', 'icons/item_E04_crossbow_lvl1.png', 1, true);
  -- Piercing Shot
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Piercing Shot', 'Charged attack that Pierces your target when fired at long range.', 'icons/item_E04_crossbow_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Charged Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Piercing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 - 40', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20 - 40', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20 - 40', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16c'), 'Piercing Shot', 'Charged attack that Pierces your target when fired at long range.', 'icons/item_E04_crossbow_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Charged Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Piercing'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 - 40', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20 - 40', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20 - 40', 'Charged Attack has Pass Through') returning "Id" into levelId;
  -- Unload
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Unload', 'A close-range burst of damage that pushes you and your enemies apart.', 'icons/item_E04_crossbow_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cone Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Knockback'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 3),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 4);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 4);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 4);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16c'), 'Unload', 'A close-range burst of damage that pushes you and your enemies apart.', 'icons/item_E04_crossbow_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cone Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Knockback'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 4);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 4);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 4);

  -- Shadowsmoke Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('shadowsmoke-crown', 'item_E04_crown', 'Crown', 4) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Shadowsmoke Crown', null, 'The horses become a cloud of dust. Her people. Gone. They do not want her.', 'icons/item_E04_crown_lvl1.png', 1, true);
  -- Shadowsmoke
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Shadowsmoke', 'A cloud of smoke that makes you and your teammates invisible. Attacking reveals you.', 'icons/item_E04_crown_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Invisible'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 18),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Shadowsmoke', 'A cloud of smoke that makes you and your teammates invisible. Attacking reveals you.', 'icons/item_E04_crown_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Invisible'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 18),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'You and your teammates gain 1.5 seconds of invisibility when leaving smoke.') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);

  -- Ringblade
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('ringblade', 'item_E04_ringblade', 'Weapon', 4) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Ringblade', null, 'A red ring. A promise. Your love will come back. It has to.', 'icons/item_E04_ringblade_lvl1.png', 1, true);
  -- Embedding Throw
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Embedding Throw', 'Ranged attack. Can embed in enemies or the environment.', 'icons/item_E04_ringblade_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Single-Shot'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Embed'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20', null) returning "Id" into levelId;
  -- Take Flight
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Take Flight', 'Teleport to your ringblade.', 'icons/item_E04_ringblade_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Teleport'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Reset on Kill'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '30', 'Eliminations reset cooldown') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Take Flight', 'Teleport to your ringblade.', 'icons/item_E04_ringblade_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Teleport'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Reset on Kill'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '24', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '24', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '24', 'Eliminations reset cooldown') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Take Flight', 'Teleport to your ringblade.', 'icons/item_E04_ringblade_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Teleport'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Reset on Kill'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '26', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '26', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '26', 'Eliminations reset cooldown') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 5);

  -- Outcast Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('outcast-amulet', 'item_E05_amulet_soullink', 'Amulet', 5) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Outcast Amulet', null, 'She is out here somewhere! Find her! Burn the witch.', 'icons/item_E05_amulet_soullink_lvl1.png', 1, true);
  -- Mark the Outcast
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Mark the Outcast', 'Mark an enemy, causing them to take increased damage. Damage dealt to the marked target is shared with their nearby allies.', 'icons/item_E05_amulet_soullink_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Single Target'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Vulnerable'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '10', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 5.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Increase'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Shared'), 75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '10', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 5.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Increase'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Shared'), 75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '10', 'Marked opponent shares up to 100% of damage with nearby teammates') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 5.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Increase'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Shared'), 100);

  -- Companion Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('companion-crown', 'item_E05_crown_critters', 'Crown', 5) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Companion Crown', null, 'What is the word for friend? Make one up.', 'icons/item_E05_crown_critters_lvl1.png', 1, true);
  -- Gloomy Groundlings
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Gloomy Groundlings', 'Summon Gloomies that attack nearby enemies. When not attacking they will heal you and your teammates.', 'icons/item_E05_crown_critters_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Heal'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Summon'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '7.0 per 0.5s per Gloomy', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 1.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 2);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '7.0 per 0.5s per Gloomy', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 1.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 2);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '7.0 per 0.5s per Gloomy', 'Summon a third Gloomy') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 1.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 2);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Gloomy Groundlings', 'Summon Gloomies that attack nearby enemies. When not attacking they will heal you and your teammates.', 'icons/item_E05_crown_critters_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Heal'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Summon'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Lifesteal'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '7.0 per 0.5s per Gloomy', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 1.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '7.0 per 0.5s per Gloomy', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 1.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '7.0 per 0.5s per Gloomy', 'Summon a third Gloomy') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 1.25),
    (levelId, (select "Id" from "Stats" where "Name" = 'Aura Range'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 50);

  -- Sneklan
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('sneklan', 'item_E05_pet', 'Weapon', 5) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Sneklan', null, 'Sink down deep to the truth of it. I''m already dead. I''m already dead. Hahahahaha.', 'icons/item_E05_pet_lvl1.png', 1, true);
  -- Ground Shark
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Ground Shark', 'Ranged attack. Burrows under obstacles and can pass through multiple enemies.', 'icons/item_E05_pet_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Underground Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '18', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 6.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '18', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 6.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '18', 'Ground Shark range is increased') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 8.5);
  -- Gloomy Trap
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Gloomy Trap', 'Root enemies in the targeted area.', 'icons/item_E05_pet_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Root'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Airborne Attack'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '18', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Root Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '18', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Root Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '18', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Root Duration'), 1.5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Gloomy Trap', 'Root enemies in the targeted area.', 'icons/item_E05_pet_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Root'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Airborne Attack'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Root Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Root Duration'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Root Duration'), 1.5);

  -- Darkling Staff
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('darkling-staff', 'item_E05_staff', 'Weapon', 5) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Darkling Staff', null, 'The wind chime sings its strange little song. Dangles in the trees. All by itself.', 'icons/item_E05_staff_lvl1.png', 1, true);
  -- Dav's Darts
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Dav''s Darts', 'Ranged attack. Fires in a burst.', 'icons/item_E05_staff_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Burst-Fire'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Homing'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '9 / 9 / 9', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '9 / 9 / 9', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '9 / 9 / 9', 'Dav''s Darts have Homing') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 9),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  -- Wall
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Wall', 'Create a destructible wall.', 'icons/item_E05_staff_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Build'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 150),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 150),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 150),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);

  -- Flamepath Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('flamepath-amulet', 'item_E06_amulet_firewall', 'Amulet', 6) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Flamepath Amulet', null, 'The war won''t reach us. How could it? The ground shakes. The walls tremble.', 'icons/item_E06_amulet_firewall_lvl1.png', 3, true);
  -- Flamepath
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Flamepath', 'Summon a path of fire.', 'icons/item_E06_amulet_firewall_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '12 per 0.5s + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '12 per 0.5s + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '12 per 0.5s + 6 DoT', 'Duration increased to 10 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 10);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Flamepath', 'Summon a path of fire.', 'icons/item_E06_amulet_firewall_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '12 per 0.5s + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '12 per 0.5s + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '12 per 0.5s + 15 DoT', 'Duration increased to 10 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 10);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Flamepath', 'Summon a path of fire.', 'icons/item_E06_amulet_firewall_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Searing Damage Over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '12 per 0.5s + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '12 per 0.5s + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '12 per 0.5s + 15 DoT', 'Duration increased to 10 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 10);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.22.0'), 'Flamepath', 'Summon a path of fire.', 'icons/item_E06_amulet_firewall_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Searing Damage Over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '12 per 0.5s + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '12 per 0.5s + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '12 per 0.5s + 15 DoT', 'Duration increased to 10 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 10);

  -- Forgefire Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('forgefire-crown', 'item_E06_crown_totem', 'Crown', 6) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Forgefire Crown', null, 'You told them they would be safe.', 'icons/item_E06_crown_totem_lvl1.png', 1, true);
  -- Forgefire
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Forgefire', 'Place a protective totem that gives you and your teammates damage mitigation.', 'icons/item_E06_crown_totem_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage Mitigation'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Summon'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 18),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Mitigation'), 40),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 100);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Mitigation'), 40),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 100);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Duration increased to 7 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Mitigation'), 40),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 100);

  -- Flaming Lantern
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('flaming-lantern', 'item_E06_lantern', 'Weapon', 6) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Flaming Lantern', null, 'An Anchor. A torch. A thing you carry when you lose your way.', 'icons/item_E06_lantern_lvl1.png', 1, true);
  -- Strike the Anvil
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Strike the Anvil', 'Final swing is a ground slam that sets the target on fire.', 'icons/item_E06_lantern_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 25 + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 25 + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 25 + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Strike the Anvil', 'Final swing is a ground slam that sets the target on fire.', 'icons/item_E06_lantern_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 / 20 / 20 / 20 / 25 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20 / 20 / 20 / 20 / 25 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20 / 20 / 20 / 20 / 25 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Strike the Anvil', 'Final swing is a ground slam that sets the target on fire.', 'icons/item_E06_lantern_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Searing Damage Over Time'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 / 20 / 20 / 20 / 25 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20 / 20 / 20 / 20 / 25 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20 / 20 / 20 / 20 / 25 + 15 DoT', null) returning "Id" into levelId;
  -- Ember Toss
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Ember Toss', 'A lobbed projectile that explodes and catches enemies on fire.', 'icons/item_E06_lantern_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Airborne Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25 + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '25 + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '25 + 6 DoT', 'Ember Toss lingers on the ground for 3 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Ember Toss', 'A lobbed projectile that explodes and catches enemies on fire.', 'icons/item_E06_lantern_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Airborne Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '25 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '25 + 15 DoT', 'Ember Toss lingers on the ground for 3 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Ember Toss', 'A lobbed projectile that explodes and catches enemies on fire.', 'icons/item_E06_lantern_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Searing Damage Over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Airborne Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '25 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '25 + 15 DoT', 'Ember Toss lingers on the ground for 3 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10);

  -- Searing Shovel
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('searing-shovel', 'item_E06_shovel', 'Weapon', 6) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Searing Shovel', null, 'Arm aches. Back is spent. Keep hammering. More heat. Bring it back to the shape you see in your mind. You can fix this.', 'icons/item_E06_shovel_lvl1.png', 1, true);
  -- Shovel Swing
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Shovel Swing', 'Final swing is a ground slam that sets the target on fire.', 'icons/item_E06_shovel_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '24 + 6 DoT / 24 + 6 DoT / 30 + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '24 + 6 DoT / 24 + 6 DoT / 30 + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '24 + 6 DoT / 24 + 6 DoT / 30 + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Shovel Swing', 'Final swing is a ground slam that sets the target on fire.', 'icons/item_E06_shovel_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '23 / 23 / 30 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '23 / 23 / 30 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '23 / 23 / 30 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Shovel Swing', 'Final swing is a ground slam that sets the target on fire.', 'icons/item_E06_shovel_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Searing Damage Over Time'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '23 / 23 / 30 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '23 / 23 / 30 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '23 / 23 / 30 + 15 DoT', null) returning "Id" into levelId;
  -- Searing Blast
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Searing Blast', 'A wave of flame that passes through targets and sets them on fire.', 'icons/item_E06_shovel_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exploding'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25 + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '25 + 6 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '25 / 10', 'Searing Blast explodes when the wave passes through a target') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Searing Blast', 'A wave of flame that passes through targets and sets them on fire.', 'icons/item_E06_shovel_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exploding'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '25 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '25 / 10', 'Searing Blast explodes when the wave passes through a target') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Searing Blast', 'A wave of flame that passes through targets and sets them on fire.', 'icons/item_E06_shovel_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Searing Damage Over Time'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exploding'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '25 + 15 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '25 / 10', 'Searing Blast explodes when the wave passes through a target') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12);

  -- Sanctuary Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('sanctuary-amulet', 'item_e07_amulet_sanctuary', 'Amulet', 7) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Sanctuary Amulet', null, 'The waves crash. The light catches mother sea''s outline. It bounces into your eye. Blinding.', 'icons/item_e07_amulet_sanctuary_lvl1.png', 1, true);
  -- Sanctuary
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Sanctuary', 'Sanctify an area. While inside it, all teammates are Steadfast.', 'icons/item_e07_amulet_sanctuary_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Steadfast'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Radius increased') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Sanctuary', 'Sanctify an area. While inside it, all teammates are Steadfast.', 'icons/item_e07_amulet_sanctuary_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Steadfast'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Breakout'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 4.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 4.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Radius increased') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6);

  -- Radiant Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('radiant-crown', 'item_E07_crown', 'Crown', 7) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Radiant Crown', null, 'Dark shadows on the surface of the water. The fishermen. Laughing. The tang of saltwater. Your lungs are filling up.', 'icons/item_E07_crown_lvl1.png', 1, true);
  -- Radiant Shield
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Radiant Shield', 'Enter an invulnerable state. Exiting creates a lifestealing explosion.', 'icons/item_E07_crown_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Invulnerable'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Lifesteal'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '15-30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '15-30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '15-30', 'Damage dealt on Radiant Shield exit now heals for 100%') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 100);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16c'), 'Radiant Shield', 'Enter an invulnerable state. Exiting creates a lifestealing explosion.', 'icons/item_E07_crown_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Invulnerable'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Lifesteal'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '15-30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '15-30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '15-30', 'Damage dealt on Radiant Shield exit now heals for 100%') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Lifesteal'), 100);

  -- Eclipse Hammer
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('eclipse-hammer', 'item_E07_hammer', 'Weapon', 7) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Eclipse Hammer', null, 'A bamboo forest. Swaying, bending, calling. Your father sees you. He is proud.', 'icons/item_E07_hammer_lvl1.png', 1, true);
  -- Joyous Pummelling
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Joyous Pummelling', 'Final swing creates a small aoe explosion.', 'icons/item_E07_hammer_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20/20/30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 1.3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20/20/30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 1.3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20/20/30', 'Last strike of Joyous Pummelling area of effect increased') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 3);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16c'), 'Joyous Pummelling', 'Final swing creates a small aoe explosion.', 'icons/item_E07_hammer_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20/20/30/30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 1.3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20/20/30/30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 1.3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20/20/30/30', 'Last strike of Joyous Pummelling area of effect increased') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 3);
  -- Righteous Swing
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Righteous Swing', 'A two-handed swing that knocks enemies back.', 'icons/item_E07_hammer_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Knockback'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16c'), 'Righteous Swing', 'A two-handed swing that knocks enemies back.', 'icons/item_E07_hammer_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Knockback'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '35', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '35', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '35', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);

  -- Glint Spear
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('glint-spear', 'item_E07_spear', 'Weapon', 7) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Glint Spear', null, 'Crouched at the edge of the boat. The drum drowns out their whispers. They watch as you take to the air. Above them all.', 'icons/item_E07_spear_lvl1.png', 1, true);
  -- Divine Thrust
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Divine Thrust', 'Charged attack that Pierces your target.', 'icons/item_E07_spear_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Charged Attack'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20-45', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20-45', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20-45', 'Reach of Divine Thrust increased when charged') returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16c'), 'Divine Thrust', 'Charged attack that Pierces your target.', 'icons/item_E07_spear_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Piercing'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Charged Attack'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20-45', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20-45', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20-45', 'Reach of Divine Thrust increased when charged') returning "Id" into levelId;
  -- Reflect
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Reflect', 'Reflect projectiles and block melee damage. Melee attackers will be mini-stunned.', 'icons/item_E07_spear_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Channeled Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage Return'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Block'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Channel Time'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Return'), 100);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Channel Time'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Return'), 100);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Channel Time'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Return'), 100);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16c'), 'Reflect', 'Reflect projectiles and block melee damage. Melee attackers will be mini-stunned.', 'icons/item_E07_spear_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Channeled Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage Return'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Block'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Channel Time'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Return'), 100);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Channel Time'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Return'), 100);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Channel Time'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Return'), 100);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Reflect', 'Reflect projectiles and block melee damage. Melee attackers will be mini-stunned.', 'icons/item_E07_spear_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Channeled Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage Return'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Block'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Channel Time'), 3.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Return'), 100);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Channel Time'), 3.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Return'), 100);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Channel Time'), 3.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Return'), 100);

  -- Vortex Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('vortex-amulet', 'item_E08_amulet_vortex', 'Amulet', 8) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Vortex Amulet', null, 'The rage curls and buckles. Feeding itself. So freeing to let go. Easy as letting out a sigh.', 'icons/item_E08_amulet_vortex_lvl1.png', 1, true);
  -- Vortex
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Vortex', 'A vortex that pulls enemies to its center, stunning them on impact.', 'icons/item_E08_amulet_vortex_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Airborne Attack'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 3.25);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 3.25);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '15', 'Stun duration increased to 1 second') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 3.25);

  -- Wrath Cleaver
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('wrath-cleaver', 'item_E08_cleaver', 'Weapon', 8) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Wrath Cleaver', null, 'A liar. A monster. A violation. A devil waiting to be found out.', 'icons/item_E08_cleaver_lvl1.png', 1, true);
  -- Cleave
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Cleave', 'Sweeping two-handed chops.', 'icons/item_E08_cleaver_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 / 20 / 25 / 30', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20 / 20 / 25 / 30', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20 / 20 / 25 / 30', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Cleave', 'Sweeping two-handed chops.', 'icons/item_E08_cleaver_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 / 20 / 23 / 25', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20 / 20 / 23 / 25', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20 / 20 / 23 / 25', null) returning "Id" into levelId;
  -- Savage Leap
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Savage Leap', 'Jump into the air and over obstacles. Slam down with crushing force.', 'icons/item_E08_cleaver_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Airborne Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Crushing'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '45', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '45', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 1.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '45', 'Stun duration increased to 1 second') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 1.5);

  -- Blinding Rage Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('blinding-rage-crown', 'item_E08_crown_stalking', 'Crown', 8) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Blinding Rage Crown', null, 'All your love. Shells scraped free of meat and bone. Gristle on the floor.', 'icons/item_E08_crown_stalking_lvl1.png', 1, true);
  -- Blinding Roar
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Blinding Roar', 'A battlecry that blinds nearby enemies.', 'icons/item_E08_crown_stalking_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Blind'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 16),
    (levelId, (select "Id" from "Stats" where "Name" = 'Blind Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Blind Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20', 'Blind duration increased to 6 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Blind Duration'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Blinding Roar', 'A battlecry that blinds nearby enemies.', 'icons/item_E08_crown_stalking_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Blind'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '22', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Blind Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '22', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Blind Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '22', 'Blind duration increased to 6 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Blind Duration'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 6);

  -- Fury Bracers
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('fury-bracers', 'item_E08_fists', 'Weapon', 8) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Fury Bracers', null, 'The Beast growls, its breath hot on your neck, "You cannot outrun yourself."', 'icons/item_E08_fists_lvl1.png', 1, true);
  -- Fury Punches
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Fury Punches', 'Light-footed punching combination.', 'icons/item_E08_fists_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '16 / 18 / 18 / 20 / 25', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '16 / 18 / 18 / 20 / 25', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '16 / 18 / 18 / 20 / 25', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Fury Punches', 'Light-footed punching combination.', 'icons/item_E08_fists_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '16 / 18 / 18 / 20 / 23', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '16 / 18 / 18 / 20 / 23', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '16 / 18 / 18 / 20 / 23', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Fury Punches', 'Light-footed punching combination.', 'icons/item_E08_fists_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '16 / 17 / 17 / 18 / 20', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '16 / 17 / 17 / 18 / 20', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '16 / 17 / 17 / 18 / 20', null) returning "Id" into levelId;
  -- Sadistic Throw
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Sadistic Throw', 'Grab a nearby enemy and hurl them away.', 'icons/item_E08_fists_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Piercing'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Grab'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Throw'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Vulnerable'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '10 / 35', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '10 / 35', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '10 / 35', 'Throwing an opponent marks them and they take an additional 25% more damage for 5 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Sadistic Throw', 'Grab a nearby enemy and hurl them away.', 'icons/item_E08_fists_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Piercing'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Grab'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Throw'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Vulnerable'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '10 / 30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '10 / 30', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '10 / 30', 'Throwing an opponent marks them and they take an additional 25% more damage for 5 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Activation Time Window'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1);

  -- Audacity Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('audacity-amulet', 'item_E09_amulet_elixer', 'Amulet', 9) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Audacity Amulet', null, 'Heart hammering in your chest. Do they know what I did? What I am?', 'icons/item_E09_amulet_elixer_lvl1.png', 1, true);
  -- Audacity
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Audacity', 'Increase damage dealt and become vulnerable.', 'icons/item_E09_amulet_elixer_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Vulnerable'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage Increase'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Increase'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Vulnerability'), 35),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Increase'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Vulnerability'), 35),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Take 20% more damage instead of 35%') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Increase'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Vulnerability'), 20),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);

  -- Payback Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('payback-crown', 'item_E09_crown_rebuke', 'Crown', 9) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Payback Crown', null, 'Yes, yes, trust me. Drink it. All of it. This will cure you. I swear.', 'icons/item_E09_crown_rebuke_lvl1.png', 1, true);
  -- Payback
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Payback', 'Enemies take damage when they attack you. This ability does not reduce or negate incoming damage.', 'icons/item_E09_crown_rebuke_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Damage Return'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Return'), 100),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Return'), 100),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Duration increased to 5 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Damage Return'), 100),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);

  -- Seeing Eye
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('seeing-eye', 'item_E09_orb', 'Weapon', 9) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Seeing Eye', null, 'The rag obscures the world in a red tint. Voices drip with pity for a snake soaked in crimson.', 'icons/item_E09_orb_lvl1.png', 1, true);
  -- Shattering Sphere
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Shattering Sphere', 'Ranged attack. Slow moving and explodes on impact.', 'icons/item_E09_orb_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exploding'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '10 + 16 AoE', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 2.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '10 + 16 AoE', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 2.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '10 + 16 AoE', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 2.5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Shattering Sphere', 'Ranged attack. Slow moving and explodes on impact.', 'icons/item_E09_orb_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exploding'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '8 + 15 AoE', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 2.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '8 + 15 AoE', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 2.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '8 + 15 AoE', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 2.5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Shattering Sphere', 'Ranged attack. Slow moving and explodes on impact.', 'icons/item_E09_orb_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exploding'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '10 + 15 AoE', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 2.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '10 + 15 AoE', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 2.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '10 + 15 AoE', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 2.5);
  -- Ruinous Downfall
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Ruinous Downfall', 'Slow all enemies in the targeted area.', 'icons/item_E09_orb_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Single-Shot'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 13),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 2);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 2);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20', 'Ruinous Downfall slow duration increased to 3 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 3);

  -- Serpent Staff
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('serpent-staff', 'item_E09_scepter', 'Weapon', 9) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Serpent Staff', null, 'On the ground. Sliding through the filth. Debased. They have not caught you. Yet.', 'icons/item_E09_scepter_lvl1.png', 1, true);
  -- Serpent Lash
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Serpent Lash', 'Whipping combination.', 'icons/item_E09_scepter_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20 / 20 / 18+18', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20 / 20 / 18+18', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20 / 20 / 18+18', null) returning "Id" into levelId;
  -- The Pillars
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'The Pillars', 'Create 3 destructible stalagmites.', 'icons/item_E09_scepter_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Build'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Knockback'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.45),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.45),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20', 'Pillars last 2 seconds longer') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.45),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);

  -- Voltaic Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('voltaic-amulet', 'item_E10_amulet_deployshield', 'Amulet', 10) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Voltaic Amulet', null, 'The belching smoke of industry. A case of ideas sitting on the cobblestone. A promise to the future. A refusal to despair.', 'icons/item_E10_amulet_deployshield_lvl1.png', 1, true);
  -- Voltaic Barrier
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Voltaic Barrier', 'A barrier that blocks enemy projectiles and allows teammates to shoot through it. Enemies who pass through are silenced.', 'icons/item_E10_amulet_deployshield_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Build'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Block'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Duration increased to 7 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.18.0.3'), 'Voltaic Barrier', 'A barrier that blocks enemy projectiles and allows teammates to shoot through it. Enemies who pass through are silenced.', 'icons/item_E10_amulet_deployshield_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Build'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Block'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Duration increased to 7 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 7);

  -- Oscillating Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('oscillating-crown', 'item_E10_crown_rewind', 'Crown', 10) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Oscillating Crown', null, 'Who is the fool now? Hmmm? Who is the FOOL?  I can''t die, I refuse to - ack!', 'icons/item_E10_crown_rewind_lvl1.png', 1, true);
  -- Oscillating Regeneration
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Oscillating Regeneration', 'Create a portal. Casting again returns to the portal and heals you.', 'icons/item_E10_crown_rewind_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Teleport'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Heal'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 18),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 10);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 10);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Heal increased to 65') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 65),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 10);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Oscillating Regeneration', 'Create a portal. Casting again returns to the portal and heals you.', 'icons/item_E10_crown_rewind_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Teleport'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Heal'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Breakout'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 18),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 10);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 10);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, 'Heal increased to 65') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Healing'), 65),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 10);

  -- Strange Device
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('strange-device', 'item_E10_device', 'Weapon', 10) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Strange Device', null, '"Partners." Each of them turning away. Laughter. Humiliation. The air is on fire.', 'icons/item_E10_device_lvl1.png', 1, true);
  -- Shock
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Shock', 'Channelled attack that damages a nearby target. DPS increases the longer the target is shocked.', 'icons/item_E10_device_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Channeled Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Soft Target'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Overheat'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '4-12 per 0.3s', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.25);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '4-12 per 0.3s', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.25);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '4-12 per 0.3s', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.25);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Shock', 'Channelled attack that damages a nearby target. DPS increases the longer the target is shocked.', 'icons/item_E10_device_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Channeled Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Soft Target'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Overheat'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '5-12 per 0.3s', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.25);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '5-12 per 0.3s', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.25);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '5-12 per 0.3s', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Tick Interval'), 0.25);
  -- Static Turret
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Static Turret', 'A stationary turret that targets the closest enemy.', 'icons/item_E10_device_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Soft Target'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Summon'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exploding'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '10', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 100);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '10', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 100);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '10', 'Static Turret detonates (30 damage) when destroyed or after 8 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 100);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.19.0.6'), 'Static Turret', 'A stationary turret that targets the closest enemy.', 'icons/item_E10_device_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Soft Target'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Summon'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exploding'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '10', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '10', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '10', 'Static Turret detonates (30 damage) when destroyed or after 8 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 50);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Static Turret', 'A stationary turret that targets the closest enemy.', 'icons/item_E10_device_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Soft Target'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Summon'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exploding'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '12', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '12', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 50);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '12', 'Static Turret detonates (30 damage) when destroyed or after 8 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 50);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.21.0'), 'Static Turret', 'A stationary turret that targets the closest enemy.', 'icons/item_E10_device_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Soft Target'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Summon'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exploding'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '12', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '12', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '12', 'Static Turret detonates (30 damage) when destroyed or after 8 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 75);

  -- Charged Rings
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('charged-rings', 'item_E10_rings', 'Weapon', 10) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Charged Rings', null, 'How do they not understand? How do they not see it?  How very special... I am?', 'icons/item_E10_rings_lvl1.png', 1, true);
  -- Particle Shot
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Particle Shot', 'Ranged attack. Charged attacks push the target back and stun.', 'icons/item_E10_rings_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Single-Shot'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Charged Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25-38', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '25-38', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '25-38', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20c'), 'Particle Shot', 'Ranged attack. Charged attacks push the target back and stun.', 'icons/item_E10_rings_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Single-Shot'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Charged Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '23-38', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '23-38', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '23-38', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 0.5);
  -- Chain Reaction
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Chain Reaction', 'A projectile that bounces between targets.', 'icons/item_E10_rings_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Bounce'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Bounce'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 0.25);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Bounce'), 6),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 0.25);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '15', 'Chain Reaction will bounce up to 8 times between targets.') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Bounce'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 0.25);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.18.0.1'), 'Chain Reaction', 'A projectile that bounces between targets.', 'icons/item_E10_rings_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Bounce'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '10', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Bounce'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '10', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Bounce'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '10', 'Chain Reaction will bounce up to 8 times between targets.') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Bounce'), 8);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.18.0.3'), 'Chain Reaction', 'A projectile that bounces between targets.', 'icons/item_E10_rings_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Bounce'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '12', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Bounce'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '12', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Bounce'), 6);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '12', 'Chain Reaction will bounce up to 8 times between targets.') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Bounce'), 8);

  -- Run Free Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('run-free-amulet', 'item_E13_amulet', 'Amulet', 13) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Run Free Amulet', null, 'Run. Run. Run. I am a comet!', 'icons/item_E13_amulet_lvl1.png', 1, true);
  -- Run Free
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Run Free', 'Surge forward, damaging enemies that you pass through.', 'icons/item_E13_amulet_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Phased'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Steadfast'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 0.45);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 0.45);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20', 'Run Free gains Lifesteal') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 0.45),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Run Free', 'Surge forward, damaging enemies that you pass through.', 'icons/item_E13_amulet_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Phased'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Steadfast'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Breakout'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Slow'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 0.45);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 0.45);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20', 'Run Free gains Lifesteal') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 0.45),
    (levelId, (select "Id" from "Stats" where "Name" = 'Slow Duration'), 1.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Speed Decrease'), 50);

  -- Ripper Blades
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('ripper-blades', 'item_E13_armBlades', 'Weapon', 13) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Ripper Blades', null, 'Tear. Rip. Alone is death.', 'icons/item_E13_armBlades_lvl1.png', 1, true);
  -- Slash and Smash
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Slash and Smash', 'Light-footed slashes.', 'icons/item_E13_armBlades_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '10', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '10', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '30', null) returning "Id" into levelId;
  -- Make them Prey
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Make them Prey', 'A cone shaped attack that makes enemy attacks less effective.', 'icons/item_E13_armBlades_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cone Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Weaken'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Weaken Duration'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Weaken Percentage'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Weaken Duration'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Weaken Percentage'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '25', 'Duration increased to 4 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Weaken Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Weaken Percentage'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 3);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20a'), 'Make them Prey', 'A cone shaped attack that makes enemy attacks less effective.', 'icons/item_E13_armBlades_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cone Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Weaken'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 14),
    (levelId, (select "Id" from "Stats" where "Name" = 'Weaken Duration'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Weaken Percentage'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '25', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Weaken Duration'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Weaken Percentage'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '25', 'Duration increased to 4 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Weaken Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Weaken Percentage'), 50),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Distance'), 3);

  -- Boom-Chakas
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('boom-chakas', 'item_E13_Bolas', 'Weapon', 13) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Boom-Chakas', null, 'Catch them. Bring them down. I want to chase.', 'icons/item_E13_Bolas_lvl1.png', 1, true);
  -- Boom-Crack
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Boom-Crack', 'Ranged attack. Explodes when charged.', 'icons/item_E13_Bolas_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Charged Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exploding'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '13', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '9', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '9', null) returning "Id" into levelId;
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20a'), 'Boom-Crack', 'Ranged attack. Explodes when charged.', 'icons/item_E13_Bolas_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Charged Attack'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Exploding'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '15', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '10', null) returning "Id" into levelId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '10', null) returning "Id" into levelId;
  -- Bind
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Bind', 'A ranged attack that Binds the target, limiting their ability to sprint or dodge.', 'icons/item_E13_Bolas_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Bind'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Stun'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 2);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '20', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 2);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '20', 'Duration increased to 5 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Stun Duration'), 1),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 3);

  -- Forefather Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('forefather-crown', 'item_E13_crown', 'Crown', 13) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Forefather Crown', null, 'Father. Stay. Please.', 'icons/item_E13_crown_lvl1.png', 1, true);
  -- Yah'Towa
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Yah''Towa', 'Summon a companion to fight beside you. He will chase pinged targets.', 'icons/item_E13_crown_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Summon'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '5 + 10 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 18),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '5 + 10 DoT', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '5 + 10 DoT', 'Hound''s health is increased to 100') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 8),
    (levelId, (select "Id" from "Stats" where "Name" = 'Health'), 100);

  -- Correction Amulet
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('correction-amulet', 'item_E14_amulet', 'Amulet', 14) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Correction Amulet', null, 'In your room, Penoshka. Stop crying, it upsets your father.', 'icons/item_E14_amulet_lvl1.png', 1, true);
  -- Lock the Door
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Lock the Door', 'A sparkling wave that tethers enemies in place. The tether can be broken by straining against it.', 'icons/item_E14_amulet_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Tether'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 3);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '15', 'Tether radius decreased') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 1.5);

  -- Sparkle Crown
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('sparkle-crown', 'item_E14_crown', 'Crown', 14) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Sparkle Crown', null, 'A bed of wet grass. Far above, lights crack open the dark. The stars die beautifully.', 'icons/item_E14_crown_lvl1.png', 1, true);
  -- Sparkle
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Sparkle', 'A projectile that bursts and forms a hazy bubble. Enemies inside the bubble are blinded.', 'icons/item_E14_crown_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Blind'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Airborne Attack'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 5);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '15', 'Blind duration Increased to 7 seconds') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 7);

  -- Looking Glass
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('looking-glass', 'item_E14_mirror', 'Weapon', 14) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Looking Glass', null, 'The creature in the mirror is thin and pale. Ghoul in a gown. Who could love something like that?', 'icons/item_E14_mirror_lvl1.png', 1, true);
  -- Flying Shards
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Flying Shards', 'Ranged attack. Can embed in enemies or the environment.', 'icons/item_E14_mirror_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Continuous-Shot'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Cooldown Reduction'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '5', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '5', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '5', '2 Extra Shards') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 7),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  -- Light Up the Sky
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Light Up the Sky', 'Detonate your Flying Shards.', 'icons/item_E14_mirror_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'AoE'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '15', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 10),
    (levelId, (select "Id" from "Stats" where "Name" = 'Area of Effect Range'), 1);

  -- Porcelain Parasol
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('porcelain-parasol', 'item_E14_parasol', 'Weapon', 14) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Porcelain Parasol', null, 'Tiny hands clutch the parasol. She is a shadow on the lawn and the sun hurts her skin.', 'icons/item_E14_parasol_lvl1.png', 1, true);
  -- Sharp Burst
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, false);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Sharp Burst', 'Ranged attack. Short range. Fires 10 shards in a cone shaped burst.', 'icons/item_E14_parasol_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '5 per shard', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 3.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '5 per shard', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 3.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '5 per shard', 'Ammo count increased to 3') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 3.5),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.18.0.1'), 'Sharp Burst', 'Ranged attack. Short range. Fires 10 shards in a cone shaped burst.', 'icons/item_E14_parasol_lvl1_ability_0.png') returning "Id" into versionId;
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, '5 per shard', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, '5 per shard', null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 2),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, '5 per shard', 'Ammo count increased to 3') returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Ammo'), 3),
    (levelId, (select "Id" from "Stats" where "Name" = 'Max Range'), 4),
    (levelId, (select "Id" from "Stats" where "Name" = 'Reload Time'), 0.75);
  -- Under the Weather
  insert into "Abilities" default values returning "Id" into abilityId;
  insert into "ItemAbilities" ("ItemId", "AbilityId", "IsSecondary") values (itemId, abilityId, true);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Under the Weather', 'A directional dodge with an invulnerable state. Reloads the Parasol.', 'icons/item_E14_parasol_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Invulnerable'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 0.4);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 0.4);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 0.4);
  insert into "AbilityVersions" ("AbilityId", "PatchId", "Name", "Description", "IconPath")
    values (abilityId, (select "Id" from "Patches" where "Version" = '0.20.0'), 'Under the Weather', 'A directional dodge with an invulnerable state. Reloads the Parasol.', 'icons/item_E14_parasol_lvl1_ability_1.png') returning "Id" into versionId;
  insert into "AbilityMechanics" ("AbilityVersionId", "MechanicId", "UnlockedAtLevel") values
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Pass Through'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Invulnerable'), 1),
    (versionId, (select "Id" from "Mechanics" where "Name" = 'Breakout'), 1);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 1, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 15),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 0.4);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 2, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 0.4);
  insert into "AbilityLevels" ("AbilityVersionId", "Level", "DamageText", "UpgradeEffect")
    values (versionId, 3, null, null) returning "Id" into levelId;
  insert into "AbilityStats" ("AbilityLevelId", "StatId", "Value") values
    (levelId, (select "Id" from "Stats" where "Name" = 'Cooldown'), 12),
    (levelId, (select "Id" from "Stats" where "Name" = 'Duration'), 0.4);

  -- Full Heal (anchor)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('full-heal', 'metaAbility_full_heal', 'Anchor', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.17.0'), 'Full Heal', 'Channel for 2.5 seconds to heal yourself to full.', null, 'icons/metaAbility_full_heal.png', 1, true);

  -- Last Wish (anchor)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('last-wish', 'metaAbility_lastwish', 'Anchor', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Last Wish', 'If you are knocked down while this ability is active, you become Phased and Revive with 100 health. Lasts 7 seconds.', null, 'icons/metaAbility_lastwish.png', 1, true);

  -- Mending Hands (anchor)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('mending-hands', 'metaAbility_mending_hands', 'Anchor', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Mending Hands', 'Damage dealt to you is converted into healing. Lasts 2 seconds and Silences your abilities.', null, 'icons/metaAbility_mending_hands.png', 1, true);
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.17.0'), 'Mending Hands', 'Damage dealt to you is converted into healing. Lasts 2 seconds and Silences your abilities.', null, 'icons/metaAbility_mending_hands.png', 1, false);
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.18.0.1'), 'Mending Hands', 'Damage dealt to you is converted into healing. Lasts 2 seconds and Silences your abilities.', null, 'icons/metaAbility_mending_hands.png', 1, true);

  -- Redrop (anchor, not in game)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('redrop', 'metaAbility_redrop', 'Anchor', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Redrop', 'Allows you to redrop at anytime on the map, leave a temporary portal behind for players to follow', null, 'icons/metaAbility_redrop.png', 1, false);

  -- Teleport to teammate (anchor, not in game)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('teleport-to-teammate', 'metaAbility_teleport_to_teammate', 'Anchor', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Teleport to teammate', 'Teleports yourself to a selected teammate.', null, 'icons/metaAbility_teleport_to_teammate.png', 1, false);

  -- Refill Consumables (anchor)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('refill-consumables', 'metaAbility_refill_consumables', 'Anchor', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.19j'), 'Refill Consumables', '*TEMP* Refills consumables to the current allowed maximum', null, 'icons/metaAbility_refill_consumables.png', 1, true);

  -- Rescue (anchor, not in game)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('rescue', 'metaAbility_rescue', 'Anchor', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Rescue', 'Teleport a downed teammate to your position and Revive them with 100 health.', null, 'icons/metaAbility_rescue.png', 1, true);
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.17.0'), 'Rescue', 'Teleport a downed teammate to your position and Revive them with 100 health.', null, 'icons/metaAbility_rescue.png', 1, false);

  -- Self Revive (anchor)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('self-revive', 'metaAbility_self_revive', 'Anchor', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.17.0'), 'Self Revive', 'Channel for 2 seconds when knocked down to pick yourself back up with 100 health', null, 'icons/metaAbility_self_revive.png', 1, true);
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.18.0.1'), 'Self Revive', 'Channel for 2 seconds when knocked down to pick yourself back up with 100 health', null, 'icons/metaAbility_self_revive.png', 1, false);
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.19j'), 'Self Revive', 'Channel for 2 seconds when knocked down to pick yourself back up with 100 health', null, 'icons/metaAbility_self_revive.png', 1, true);

  -- Summon Shrine (anchor)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('summon-shrine', 'metaAbility_summon_vendor', 'Anchor', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Summon Shrine', 'Summon a Shrine. Your team can purchase items and resurrect fallen allies here. Lasts 30 seconds.', null, 'icons/metaAbility_summon_vendor.png', 1, true);

  -- Teleport Team (anchor, not in game)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('teleport-team', 'metaAbility_teleport_team', 'Anchor', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Teleport Team', 'Teleports your team to your location', null, 'icons/metaAbility_teleport_team.png', 1, false);

  -- Transform Item (anchor, not in game)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('transform-item', 'metaAbility_transform_item', 'Anchor', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Transform Item', 'Transform an item on the ground to an equivalent eternal item', null, 'icons/metaAbility_transform_item.png', 1, false);

  -- Upgrade Item (anchor, not in game)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('upgrade-item', 'metaAbility_upgrade_item', 'Anchor', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.23.0'), 'Upgrade Item', 'Upgrade an item in your inventory', null, 'icons/metaAbility_upgrade_item.png', 1, false);

  -- Vision Pulse (anchor, not in game)
  insert into "Items" ("Slug", "GameIdentifier", "Slot", "EternalId")
    values ('vision-pulse', 'metaAbility_vision_pulse', 'Anchor', null) returning "Id" into itemId;
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.16.0'), 'Vision Pulse', 'Temporarily give your team vision of enemy players on the map.', null, 'icons/metaAbility_vision_pulse.png', 1, true);
  insert into "ItemVersions" ("ItemId", "PatchId", "Name", "Description", "Lore", "IconPath", "MaxStackCount", "IsActive")
    values (itemId, (select "Id" from "Patches" where "Version" = '0.17.1'), 'Vision Pulse', 'Temporarily give your team vision of enemy players on the map.', null, 'icons/metaAbility_vision_pulse.png', 1, false);
end
$seed$;
