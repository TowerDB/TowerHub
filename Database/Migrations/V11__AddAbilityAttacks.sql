-- Damage as rows rather than AbilityLevels.DamageText: adds AbilityAttacks, converts the text, drops the column,
-- then renames the glossary terms the game renamed and fills in combo hits the seed left out.

-- Enums/DamageKind.sql
-- Direct lands on hit and Area splashes around it. OverTime is Value spread over DurationSeconds once applied.
-- Periodic is Value every IntervalSeconds while its condition holds, such as standing in an aura, so it has no total.
create type "DamageKind" as enum ('Direct', 'Area', 'OverTime', 'Periodic');

-- Tables/AbilityAttacks.sql
-- One row per hit at an ability level. Attacks land in Sequence order and hits sharing a Sequence land together,
-- so "15 / 15 / 10+10" is sequences 1, 2 and 3, the last with two hits.
create table "AbilityAttacks" (
  "AbilityLevelId" integer not null references "AbilityLevels" ("Id") on delete cascade,
  "Sequence" smallint not null constraint "AbilityAttacksSequenceCheck" check ("Sequence" >= 1),
  "Hit" smallint not null constraint "AbilityAttacksHitCheck" check ("Hit" >= 1),
  "Kind" "DamageKind" not null,
  "Value" numeric(8, 2) not null,
  "MaxValue" numeric(8, 2), -- a charge or ramp: Value up to MaxValue
  "DurationSeconds" numeric(8, 2),
  "IntervalSeconds" numeric(8, 2),
  primary key ("AbilityLevelId", "Sequence", "Hit"),
  constraint "AbilityAttacksMaxValueCheck" check ("MaxValue" > "Value"),
  constraint "AbilityAttacksDurationSecondsCheck" check (("DurationSeconds" is not null) = ("Kind" = 'OverTime')),
  constraint "AbilityAttacksIntervalSecondsCheck" check (("IntervalSeconds" is not null) = ("Kind" = 'Periodic'))
);

-- Conversion. The text was written by hand and isn't consistent
-- ("/" is a sequence, a range or a splash depending on the ability), so each string is mapped here rather than parsed.
-- Searing lasts 3s and Tsu'bo's bleed 5s, in every patch. Shock ticks every 0.25s, which its text rounded to 0.3s.
insert into "AbilityAttacks" ("AbilityLevelId", "Sequence", "Hit", "Kind", "Value", "MaxValue", "DurationSeconds", "IntervalSeconds")
select level."Id", attack."Sequence", attack."Hit", attack."Kind"::"DamageKind", attack."Value", attack."MaxValue",
  attack."DurationSeconds", attack."IntervalSeconds"
from "AbilityLevels" level
join (
  values
    -- Axe Combo
    ('18 / 18 / 18 / 18', null, 1, 1, 'Direct', 18, null, null, null),
    ('18 / 18 / 18 / 18', null, 2, 1, 'Direct', 18, null, null, null),
    ('18 / 18 / 18 / 18', null, 3, 1, 'Direct', 18, null, null, null),
    ('18 / 18 / 18 / 18', null, 4, 1, 'Direct', 18, null, null, null),
    -- Axe Combo
    ('19 / 19 / 21 / 21', null, 1, 1, 'Direct', 19, null, null, null),
    ('19 / 19 / 21 / 21', null, 2, 1, 'Direct', 19, null, null, null),
    ('19 / 19 / 21 / 21', null, 3, 1, 'Direct', 21, null, null, null),
    ('19 / 19 / 21 / 21', null, 4, 1, 'Direct', 21, null, null, null),
    -- Banish, Block & Bash, Bull Rush, Righteous Swing, Slash and Smash, ...
    ('30', null, 1, 1, 'Direct', 30, null, null, null),
    -- Banish, Curtain Call, Righteous Swing
    ('35', null, 1, 1, 'Direct', 35, null, null, null),
    -- Barrage, Disquieting Metamorphosis, Sky Strike
    ('40', null, 1, 1, 'Direct', 40, null, null, null),
    -- Bashing Combo
    ('24 / 24 / 28', null, 1, 1, 'Direct', 24, null, null, null),
    ('24 / 24 / 28', null, 2, 1, 'Direct', 24, null, null, null),
    ('24 / 24 / 28', null, 3, 1, 'Direct', 28, null, null, null),
    -- Bashing Combo
    ('25 / 25 / 28', null, 1, 1, 'Direct', 25, null, null, null),
    ('25 / 25 / 28', null, 2, 1, 'Direct', 25, null, null, null),
    ('25 / 25 / 28', null, 3, 1, 'Direct', 28, null, null, null),
    -- Bind, Blinding Roar, Clusterbomb, Creative Outburst, Embedding Thro...
    ('20', null, 1, 1, 'Direct', 20, null, null, null),
    -- Blade Barrier, Flying Shards
    ('5', null, 1, 1, 'Direct', 5, null, null, null),
    -- Blade Barrier
    ('6', null, 1, 1, 'Direct', 6, null, null, null),
    -- Blinding Roar, Bow Shot
    ('22', null, 1, 1, 'Direct', 22, null, null, null),
    -- Boom-Crack, Chain Reaction, Mark the Outcast, Slash and Smash, Stat...
    ('10', null, 1, 1, 'Direct', 10, null, null, null),
    -- Boom-Crack
    ('13', null, 1, 1, 'Direct', 13, null, null, null),
    -- Boom-Crack, Chain Reaction, Creative Outburst, Light Up the Sky, Lo...
    ('15', null, 1, 1, 'Direct', 15, null, null, null),
    -- Boom-Crack
    ('9', null, 1, 1, 'Direct', 9, null, null, null),
    -- Callous Swipes
    ('26 / 26', null, 1, 1, 'Direct', 26, null, null, null),
    ('26 / 26', null, 2, 1, 'Direct', 26, null, null, null),
    -- Callous Swipes
    ('28 / 28', null, 1, 1, 'Direct', 28, null, null, null),
    ('28 / 28', null, 2, 1, 'Direct', 28, null, null, null),
    -- Chain Reaction, Static Turret
    ('12', null, 1, 1, 'Direct', 12, null, null, null),
    -- Charging Slam
    ('40-60', null, 1, 1, 'Direct', 40, 60, null, null),
    -- Cleave
    ('20 / 20 / 23 / 25', null, 1, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 23 / 25', null, 2, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 23 / 25', null, 3, 1, 'Direct', 23, null, null, null),
    ('20 / 20 / 23 / 25', null, 4, 1, 'Direct', 25, null, null, null),
    -- Cleave
    ('20 / 20 / 25 / 30', null, 1, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 25 / 30', null, 2, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 25 / 30', null, 3, 1, 'Direct', 25, null, null, null),
    ('20 / 20 / 25 / 30', null, 4, 1, 'Direct', 30, null, null, null),
    -- Cull the Herd
    ('20 + 10 DoT', null, 1, 1, 'Direct', 20, null, null, null),
    ('20 + 10 DoT', null, 1, 2, 'OverTime', 10, null, 5, null),
    -- Dav's Darts
    ('9 / 9 / 9', null, 1, 1, 'Direct', 9, null, null, null),
    ('9 / 9 / 9', null, 1, 2, 'Direct', 9, null, null, null),
    ('9 / 9 / 9', null, 1, 3, 'Direct', 9, null, null, null),
    -- Disquieting Metamorphosis, Savage Leap
    ('45', null, 1, 1, 'Direct', 45, null, null, null),
    -- Divine Thrust
    ('20-45', null, 1, 1, 'Direct', 20, 45, null, null),
    -- Ember Toss, Searing Blast
    ('25 + 15 DoT', null, 1, 1, 'Direct', 25, null, null, null),
    ('25 + 15 DoT', null, 1, 2, 'OverTime', 15, null, 3, null),
    -- Ember Toss, Searing Blast
    ('25 + 6 DoT', null, 1, 1, 'Direct', 25, null, null, null),
    ('25 + 6 DoT', null, 1, 2, 'OverTime', 6, null, 3, null),
    -- Fire Cage
    ('20 / 45 + 15 DoT', null, 1, 1, 'Direct', 20, 45, null, null),
    ('20 / 45 + 15 DoT', null, 1, 2, 'OverTime', 15, null, 3, null),
    -- Fire Cage
    ('30 / 45 + 15 DoT', null, 1, 1, 'Direct', 30, 45, null, null),
    ('30 / 45 + 15 DoT', null, 1, 2, 'OverTime', 15, null, 3, null),
    -- Fire Cage
    ('30 / 45 + 6 DoT', null, 1, 1, 'Direct', 30, 45, null, null),
    ('30 / 45 + 6 DoT', null, 1, 2, 'OverTime', 6, null, 3, null),
    -- Flamepath
    ('12 per 0.5s + 15 DoT', null, 1, 1, 'Periodic', 12, null, null, 0.5),
    ('12 per 0.5s + 15 DoT', null, 1, 2, 'OverTime', 15, null, 3, null),
    -- Flamepath
    ('12 per 0.5s + 6 DoT', null, 1, 1, 'Periodic', 12, null, null, 0.5),
    ('12 per 0.5s + 6 DoT', null, 1, 2, 'OverTime', 6, null, 3, null),
    -- Fury Punches
    ('16 / 17 / 17 / 18 / 20', null, 1, 1, 'Direct', 16, null, null, null),
    ('16 / 17 / 17 / 18 / 20', null, 2, 1, 'Direct', 17, null, null, null),
    ('16 / 17 / 17 / 18 / 20', null, 3, 1, 'Direct', 17, null, null, null),
    ('16 / 17 / 17 / 18 / 20', null, 4, 1, 'Direct', 18, null, null, null),
    ('16 / 17 / 17 / 18 / 20', null, 5, 1, 'Direct', 20, null, null, null),
    -- Fury Punches
    ('16 / 18 / 18 / 20 / 23', null, 1, 1, 'Direct', 16, null, null, null),
    ('16 / 18 / 18 / 20 / 23', null, 2, 1, 'Direct', 18, null, null, null),
    ('16 / 18 / 18 / 20 / 23', null, 3, 1, 'Direct', 18, null, null, null),
    ('16 / 18 / 18 / 20 / 23', null, 4, 1, 'Direct', 20, null, null, null),
    ('16 / 18 / 18 / 20 / 23', null, 5, 1, 'Direct', 23, null, null, null),
    -- Fury Punches
    ('16 / 18 / 18 / 20 / 25', null, 1, 1, 'Direct', 16, null, null, null),
    ('16 / 18 / 18 / 20 / 25', null, 2, 1, 'Direct', 18, null, null, null),
    ('16 / 18 / 18 / 20 / 25', null, 3, 1, 'Direct', 18, null, null, null),
    ('16 / 18 / 18 / 20 / 25', null, 4, 1, 'Direct', 20, null, null, null),
    ('16 / 18 / 18 / 20 / 25', null, 5, 1, 'Direct', 25, null, null, null),
    -- Gloomy Groundlings
    ('7.0 per 0.5s per Gloomy', 1, 1, 1, 'Periodic', 7, null, null, 0.5),
    ('7.0 per 0.5s per Gloomy', 1, 1, 2, 'Periodic', 7, null, null, 0.5),
    ('7.0 per 0.5s per Gloomy', 2, 1, 1, 'Periodic', 7, null, null, 0.5),
    ('7.0 per 0.5s per Gloomy', 2, 1, 2, 'Periodic', 7, null, null, 0.5),
    ('7.0 per 0.5s per Gloomy', 3, 1, 1, 'Periodic', 7, null, null, 0.5),
    ('7.0 per 0.5s per Gloomy', 3, 1, 2, 'Periodic', 7, null, null, 0.5),
    ('7.0 per 0.5s per Gloomy', 3, 1, 3, 'Periodic', 7, null, null, 0.5),
    -- Gloomy Swarm
    ('8', null, 1, 1, 'Direct', 8, null, null, null),
    -- Gloomy Trap, Ground Shark
    ('18', null, 1, 1, 'Direct', 18, null, null, null),
    -- Heavy Combo
    ('32 / 32', null, 1, 1, 'Direct', 32, null, null, null),
    ('32 / 32', null, 2, 1, 'Direct', 32, null, null, null),
    -- Icebreaker
    ('28', null, 1, 1, 'Direct', 28, null, null, null),
    -- Joyous Pummelling
    ('20/20/30', null, 1, 1, 'Direct', 20, null, null, null),
    ('20/20/30', null, 2, 1, 'Direct', 20, null, null, null),
    ('20/20/30', null, 3, 1, 'Direct', 30, null, null, null),
    -- Joyous Pummelling
    ('20/20/30/30', null, 1, 1, 'Direct', 20, null, null, null),
    ('20/20/30/30', null, 2, 1, 'Direct', 20, null, null, null),
    ('20/20/30/30', null, 3, 1, 'Direct', 30, null, null, null),
    ('20/20/30/30', null, 4, 1, 'Direct', 30, null, null, null),
    -- Krurian Handshake
    ('50', null, 1, 1, 'Direct', 50, null, null, null),
    -- Look How I Shine
    ('80', null, 1, 1, 'Direct', 80, null, null, null),
    -- Magnetic Field, Make them Prey, Startling Lunge, Unload, Whirling S...
    ('25', null, 1, 1, 'Direct', 25, null, null, null),
    -- Particle Shot
    ('23-38', null, 1, 1, 'Direct', 23, 38, null, null),
    -- Particle Shot
    ('25-38', null, 1, 1, 'Direct', 25, 38, null, null),
    -- Piercing Shot
    ('20 - 40', null, 1, 1, 'Direct', 20, 40, null, null),
    -- Pirouette Throw
    ('14', null, 1, 1, 'Direct', 14, null, null, null),
    -- Pirouette Throw
    ('9 / 9', null, 1, 1, 'Direct', 9, null, null, null),
    ('9 / 9', null, 1, 2, 'Direct', 9, null, null, null),
    -- Pragmatic Slashes
    ('20 / 20 / 23', null, 1, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 23', null, 2, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 23', null, 3, 1, 'Direct', 23, null, null, null),
    -- Radiant Shield
    ('15-30', null, 1, 1, 'Direct', 15, 30, null, null),
    -- Rapid Fire
    ('17', null, 1, 1, 'Direct', 17, null, null, null),
    -- Sadistic Throw
    ('10 / 30', null, 1, 1, 'Direct', 10, null, null, null),
    ('10 / 30', null, 2, 1, 'Direct', 30, null, null, null),
    -- Sadistic Throw
    ('10 / 35', null, 1, 1, 'Direct', 10, null, null, null),
    ('10 / 35', null, 2, 1, 'Direct', 35, null, null, null),
    -- Scratch and Shred
    ('16 / 16 / 16 / 18', null, 1, 1, 'Direct', 16, null, null, null),
    ('16 / 16 / 16 / 18', null, 2, 1, 'Direct', 16, null, null, null),
    ('16 / 16 / 16 / 18', null, 3, 1, 'Direct', 16, null, null, null),
    ('16 / 16 / 16 / 18', null, 4, 1, 'Direct', 18, null, null, null),
    -- Scratch and Shred
    ('8 / 8 / 16 / 16 / 18', null, 1, 1, 'Direct', 8, null, null, null),
    ('8 / 8 / 16 / 16 / 18', null, 2, 1, 'Direct', 8, null, null, null),
    ('8 / 8 / 16 / 16 / 18', null, 3, 1, 'Direct', 16, null, null, null),
    ('8 / 8 / 16 / 16 / 18', null, 4, 1, 'Direct', 16, null, null, null),
    ('8 / 8 / 16 / 16 / 18', null, 5, 1, 'Direct', 18, null, null, null),
    -- Searing Blast
    ('25 / 10', null, 1, 1, 'Direct', 25, null, null, null),
    ('25 / 10', null, 1, 2, 'Area', 10, null, null, null),
    -- Serpent Lash
    ('20 / 20 / 18+18', null, 1, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 18+18', null, 2, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 18+18', null, 3, 1, 'Direct', 18, null, null, null),
    ('20 / 20 / 18+18', null, 3, 2, 'Direct', 18, null, null, null),
    -- Sharp Burst
    ('5 per shard', null, 1, 1, 'Direct', 5, null, null, null),
    ('5 per shard', null, 1, 2, 'Direct', 5, null, null, null),
    ('5 per shard', null, 1, 3, 'Direct', 5, null, null, null),
    ('5 per shard', null, 1, 4, 'Direct', 5, null, null, null),
    ('5 per shard', null, 1, 5, 'Direct', 5, null, null, null),
    ('5 per shard', null, 1, 6, 'Direct', 5, null, null, null),
    ('5 per shard', null, 1, 7, 'Direct', 5, null, null, null),
    ('5 per shard', null, 1, 8, 'Direct', 5, null, null, null),
    ('5 per shard', null, 1, 9, 'Direct', 5, null, null, null),
    ('5 per shard', null, 1, 10, 'Direct', 5, null, null, null),
    -- Shattering Sphere
    ('10 + 15 AoE', null, 1, 1, 'Direct', 10, null, null, null),
    ('10 + 15 AoE', null, 1, 2, 'Area', 15, null, null, null),
    -- Shattering Sphere
    ('10 + 16 AoE', null, 1, 1, 'Direct', 10, null, null, null),
    ('10 + 16 AoE', null, 1, 2, 'Area', 16, null, null, null),
    -- Shattering Sphere
    ('8 + 15 AoE', null, 1, 1, 'Direct', 8, null, null, null),
    ('8 + 15 AoE', null, 1, 2, 'Area', 15, null, null, null),
    -- Shock
    ('4-12 per 0.3s', null, 1, 1, 'Periodic', 4, 12, null, 0.25),
    -- Shock
    ('5-12 per 0.3s', null, 1, 1, 'Periodic', 5, 12, null, 0.25),
    -- Shovel Swing
    ('23 / 23 / 30 + 15 DoT', null, 1, 1, 'Direct', 23, null, null, null),
    ('23 / 23 / 30 + 15 DoT', null, 2, 1, 'Direct', 23, null, null, null),
    ('23 / 23 / 30 + 15 DoT', null, 3, 1, 'Direct', 30, null, null, null),
    ('23 / 23 / 30 + 15 DoT', null, 3, 2, 'OverTime', 15, null, 3, null),
    -- Shovel Swing
    ('24 + 6 DoT / 24 + 6 DoT / 30 + 6 DoT', null, 1, 1, 'Direct', 24, null, null, null),
    ('24 + 6 DoT / 24 + 6 DoT / 30 + 6 DoT', null, 1, 2, 'OverTime', 6, null, 3, null),
    ('24 + 6 DoT / 24 + 6 DoT / 30 + 6 DoT', null, 2, 1, 'Direct', 24, null, null, null),
    ('24 + 6 DoT / 24 + 6 DoT / 30 + 6 DoT', null, 2, 2, 'OverTime', 6, null, 3, null),
    ('24 + 6 DoT / 24 + 6 DoT / 30 + 6 DoT', null, 3, 1, 'Direct', 30, null, null, null),
    ('24 + 6 DoT / 24 + 6 DoT / 30 + 6 DoT', null, 3, 2, 'OverTime', 6, null, 3, null),
    -- Slashing Variation
    ('15 / 15 / 10+10', null, 1, 1, 'Direct', 15, null, null, null),
    ('15 / 15 / 10+10', null, 2, 1, 'Direct', 15, null, null, null),
    ('15 / 15 / 10+10', null, 3, 1, 'Direct', 10, null, null, null),
    ('15 / 15 / 10+10', null, 3, 2, 'Direct', 10, null, null, null),
    -- Spiral Strike
    ('25 / 25', null, 1, 1, 'Direct', 25, null, null, null),
    ('25 / 25', null, 2, 1, 'Direct', 25, null, null, null),
    -- Spiral Strike
    ('30 / 30', null, 1, 1, 'Direct', 30, null, null, null),
    ('30 / 30', null, 2, 1, 'Direct', 30, null, null, null),
    -- Strike the Anvil
    ('18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 25 + 6 DoT', null, 1, 1, 'Direct', 18, null, null, null),
    ('18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 25 + 6 DoT', null, 1, 2, 'OverTime', 6, null, 3, null),
    ('18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 25 + 6 DoT', null, 2, 1, 'Direct', 18, null, null, null),
    ('18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 25 + 6 DoT', null, 2, 2, 'OverTime', 6, null, 3, null),
    ('18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 25 + 6 DoT', null, 3, 1, 'Direct', 18, null, null, null),
    ('18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 25 + 6 DoT', null, 3, 2, 'OverTime', 6, null, 3, null),
    ('18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 25 + 6 DoT', null, 4, 1, 'Direct', 18, null, null, null),
    ('18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 25 + 6 DoT', null, 4, 2, 'OverTime', 6, null, 3, null),
    ('18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 25 + 6 DoT', null, 5, 1, 'Direct', 25, null, null, null),
    ('18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 18 + 6 DoT / 25 + 6 DoT', null, 5, 2, 'OverTime', 6, null, 3, null),
    -- Strike the Anvil
    ('20 / 20 / 20 / 20 / 25 + 15 DoT', null, 1, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 20 / 20 / 25 + 15 DoT', null, 2, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 20 / 20 / 25 + 15 DoT', null, 3, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 20 / 20 / 25 + 15 DoT', null, 4, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 20 / 20 / 25 + 15 DoT', null, 5, 1, 'Direct', 25, null, null, null),
    ('20 / 20 / 20 / 20 / 25 + 15 DoT', null, 5, 2, 'OverTime', 15, null, 3, null),
    -- Sweeping Strikes
    ('17 / 20 / 20 / 22', null, 1, 1, 'Direct', 17, null, null, null),
    ('17 / 20 / 20 / 22', null, 2, 1, 'Direct', 20, null, null, null),
    ('17 / 20 / 20 / 22', null, 3, 1, 'Direct', 20, null, null, null),
    ('17 / 20 / 20 / 22', null, 4, 1, 'Direct', 22, null, null, null),
    -- Sweeping Strikes
    ('20 / 20 / 20 / 20', null, 1, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 20 / 20', null, 2, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 20 / 20', null, 3, 1, 'Direct', 20, null, null, null),
    ('20 / 20 / 20 / 20', null, 4, 1, 'Direct', 20, null, null, null),
    -- Take Flight
    ('24', null, 1, 1, 'Direct', 24, null, null, null),
    -- Take Flight
    ('26', null, 1, 1, 'Direct', 26, null, null, null),
    -- The Parliament
    ('12 per 0.5s', null, 1, 1, 'Periodic', 12, null, null, 0.5),
    -- Thin Skinned Thrash
    ('10 / 10 / 12+12', null, 1, 1, 'Direct', 10, null, null, null),
    ('10 / 10 / 12+12', null, 2, 1, 'Direct', 10, null, null, null),
    ('10 / 10 / 12+12', null, 3, 1, 'Direct', 12, null, null, null),
    ('10 / 10 / 12+12', null, 3, 2, 'Direct', 12, null, null, null),
    -- Thin Skinned Thrash
    ('12 / 12 / 14+14', null, 1, 1, 'Direct', 12, null, null, null),
    ('12 / 12 / 14+14', null, 2, 1, 'Direct', 12, null, null, null),
    ('12 / 12 / 14+14', null, 3, 1, 'Direct', 14, null, null, null),
    ('12 / 12 / 14+14', null, 3, 2, 'Direct', 14, null, null, null),
    -- Thin Skinned Thrash
    ('14 / 14 / 12+12', null, 1, 1, 'Direct', 14, null, null, null),
    ('14 / 14 / 12+12', null, 2, 1, 'Direct', 14, null, null, null),
    ('14 / 14 / 12+12', null, 3, 1, 'Direct', 12, null, null, null),
    ('14 / 14 / 12+12', null, 3, 2, 'Direct', 12, null, null, null),
    -- Twisting Thorn
    ('10/40', null, 1, 1, 'Direct', 10, null, null, null),
    ('10/40', null, 2, 1, 'Direct', 40, null, null, null),
    -- Twisting Thorn
    ('10/45', null, 1, 1, 'Direct', 10, null, null, null),
    ('10/45', null, 2, 1, 'Direct', 45, null, null, null),
    -- Yah'Towa
    ('5 + 10 DoT', null, 1, 1, 'Direct', 5, null, null, null),
    ('5 + 10 DoT', null, 1, 2, 'OverTime', 10, null, 5, null)
) as attack("DamageText", "Level", "Sequence", "Hit", "Kind", "Value", "MaxValue", "DurationSeconds", "IntervalSeconds")
  -- Level is set only where the text means a different number of hits at each level.
  on attack."DamageText" = level."DamageText" and (attack."Level" is null or attack."Level" = level."Level");

-- A string missing above would lose its damage once the column is dropped below, so stop instead.
do $$
declare
  unmapped text;
begin
  select string_agg(distinct level."DamageText", ', ') into unmapped
  from "AbilityLevels" level
  where level."DamageText" is not null
    and not exists (select from "AbilityAttacks" attack where attack."AbilityLevelId" = level."Id");

  if unmapped is not null then
    raise exception 'No AbilityAttacks mapping for DamageText: %', unmapped;
  end if;
end $$;

alter table "AbilityLevels" drop column "DamageText";

-- The game renamed these. Versions point at the glossary row, so renaming it renames them in every version.
update "Mechanics" set "Name" = 'DoT' where "Name" = 'Damage over Time';
update "Mechanics" set "Name" = 'Searing' where "Name" = 'Searing Damage Over Time';
update "Mechanics" set "Name" = 'Payback' where "Name" = 'Damage Return';
update "Mechanics" set "Name" = 'Speed Boost' where "Name" = 'Movement Increase';
update "Mechanics" set "Definition" = 'Outdated, see Payback.' where "Name" = 'Reflect';
update "Stats" set "Name" = 'Payback' where "Name" = 'Damage Return';

-- The seed kept only the first hit of these combos. Fill in the rest, taking what 1.0.0 lists to be unchanged.
-- Boom-Crack: the charged explosion's 8 / 8 / 8.
insert into "AbilityAttacks" ("AbilityLevelId", "Sequence", "Hit", "Kind", "Value")
select level."Id", extra."Sequence", 1, 'Direct'::"DamageKind", 8
from "AbilityVersions" version
join "Patches" patch on patch."Id" = version."PatchId"
join "AbilityLevels" level on level."AbilityVersionId" = version."Id"
cross join (values (2::smallint), (3::smallint), (4::smallint)) as extra("Sequence")
where version."Name" = 'Boom-Crack' and patch."Version" <> '1.0.0';

-- Slash and Smash was 10, 10 and 30 across the levels. Every level is 10 / 10 / 30.
update "AbilityAttacks" attack set "Value" = 10
from "AbilityLevels" level
join "AbilityVersions" version on version."Id" = level."AbilityVersionId"
join "Patches" patch on patch."Id" = version."PatchId"
where attack."AbilityLevelId" = level."Id" and attack."Sequence" = 1 and attack."Hit" = 1
  and version."Name" = 'Slash and Smash' and patch."Version" <> '1.0.0';

insert into "AbilityAttacks" ("AbilityLevelId", "Sequence", "Hit", "Kind", "Value")
select level."Id", extra."Sequence", 1, 'Direct'::"DamageKind", extra."Value"
from "AbilityVersions" version
join "Patches" patch on patch."Id" = version."PatchId"
join "AbilityLevels" level on level."AbilityVersionId" = version."Id"
cross join (values (2::smallint, 10), (3::smallint, 30)) as extra("Sequence", "Value")
where version."Name" = 'Slash and Smash' and patch."Version" <> '1.0.0';
