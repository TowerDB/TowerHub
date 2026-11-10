---
name: analyze-arkheron-build
description: Review an Arkheron API build JSON (the items/en-US.json file) for inconsistencies and for data a consumer that imports it into a versioned database would throw on, drop or read wrongly. Use when the user gives a build JSON to check before publishing it or after a consumer reports a problem.
---

# Review an Arkheron build for import problems

The consumer reads the build into a database of eternals, items and abilities, with a version written only when something changed. It reads damage from `damageValues`, `attacks` and the other damage fields, and anything the build doesn't give it carries over from the previous version. This review finds what that would get wrong.

Read the file with Grep and Read only. Never run, write or install code to analyze it (no scripts, no `node`, `python` or `jq`). The file is large (about 650 KB) and may be one line, so never Read it whole.

Patterns below use `\s*` so they work on minified and pretty-printed files. Pass `multiline: true` to Grep, `output_mode: "content"`, and `-o` to print only the match. Page long results with `head_limit` and `offset`: about 40 abilities a page on a minified file, where each match is one line. A pretty-printed file prints a match over several lines, so count its lines instead (about 40 per ability, so a `head_limit` near 1500).

## 1. Structure (the consumer fails outright on these)

Count with `output_mode: "count"` and chase any mismatch.

- Eternals: `"identifier":\s*"eternal_E\d+"` should equal `"identifier":\s*"eternal_`.
- Items: list `"identifier":\s*"item_[^"]*",\s*"upgradeLevel":\s*\d+` with `-o`. Each item is `_lvl1` to `_lvl3` with `upgradeLevel` matching the suffix, or no suffix and level 1. Bundles (`_bundle`) are ignored.
- Slots: `"categoryName":\s*"(?:Weapon|Amulet|Crown|Consumable)"` should match every `"categoryName"`.
- An item identifier such as `item_E07_...` has an E number that must be an eternal in the build. E00 means shared.
- Each item has at most two abilities, and the same number at every level. Check this in the ability list below.
- Every mechanic's `levels` is non-empty and within 1 to 3: grep `"levels":\s*\[[^\]]*\]` and look for anything else.

## 2. Abilities, one at a time

List every ability with its damage block. A match runs from the name to `ammo`, which holds every damage field because they're written in that order:

```
"displayName":\s*"[^"]*",\s*"displayDescription":\s*"(?:[^"\\]|\\.)*",\s*"displayDescriptionTemplate":\s*"(?:[^"\\]|\\.)*",\s*"icon":.*?"ammo":\s*[0-9.]+
```

Items list their abilities in level order: ability 1 and 2 at level 1, then level 2, then level 3. Check each ability against the rules below, and write down the ability name, the level and what's wrong.

- **Damage only in the text:** the description says "N DMG" but the ability has no `damageValues`, `damageString` or `damageOverTime`, and isn't healing. The consumer keeps the previous version's damage, so a changed number never reaches it.
- **Values against text:** each `{damageValues[i]}` in the template must appear as that number in the description (`40.0` as `40`). If they disagree, the consumer uses the values.
- **`attacks` indexes:** each must be below the number of `damageValues`, or the import fails. Each value should be used, or it's dropped. An empty `attacks` is treated as no damage given. With no `attacks` and more than one value, each value is read as its own attack in turn.
- **Ramp** (`damageType: "Ramp"`): needs exactly two values, the second higher, and no `attacks`. It's read as one hit from the lowest to the highest.
- **`chargeDamage`:** must be above the first value, or it's ignored.
- **`damageOverTime`:** `durationSeconds` and `totalDamage` should appear in the description. It's read as an over-time hit after the last attack, and `areaOfEffectDamage` as splash after the last attack.
- **`repeatInterval`:** read as the ticks of an ability. An ability with one attack and a `repeatInterval` is read as damage that repeats ("12 per 0.5s"). It should match the description ("/0.3s", "per 0.5s") and must not equal the ability's duration. It must also be on every level of the ability: the first level that has one is used for all of them.
- **`isHealing`:** the values aren't read as damage. Flag a `repeatInterval` on healing, which is often the heal's duration instead of its tick rate.
- **`damageType: "String"` / `damageString`:** can't be read, so the damage isn't taken from the build. A new ability gets none. Prefer `damageValues` and `attacks`.
- **Ambiguous layout:** three or more identical single-hit attacks, such as `[[0],[1],[2]]` with `[9,9,9]`, could be hits landing together or one after another. `[[0,1,2]]` is three hits at once and `[[0],[1],[2]]` three in turn. Check which the game does.
- **Cooldown:** the description's last line "Ns Cooldown." should match `cooldownSeconds`.
- **Across levels:** the name should be the same (the first level's is used), damage shouldn't drop at a higher level, and the layout should match.
- **Text:** an empty description, or broken characters. Grep `\x{FFFD}|â€|Ã` for these.

## 3. Upgrades

Grep `"upgradeInfo":\s*"[^"]*"`. An item with three levels should have a level 3 `upgradeInfo`. The consumer applies it to the secondary ability, or the only one, so for an item with two abilities, say which one it's meant for, since the build doesn't. Level 1's placeholder and level 2's "Cooldown reduced" are ignored.

## 4. Glossary

Mechanics and stats are matched by name, ignoring case. A name spelled any other way becomes a new entry, and a new stat's unit is guessed from its last word.

- Mechanics: grep `"identifier":\s*"mechanic_[^"]*",\s*"name":\s*"[^"]*"` with `-o`. One identifier with two spellings, or two identifiers with one spelling, is inconsistent. The first definition seen is kept, so look for one mechanic with different definitions.
- Stats: grep `"statName":\s*"[^"]*"` with `-o` and look for spellings that differ apart from case. List the stats that are new or unusual so their units can be checked.
- Eternals: `setBonuses` should have one entry in "Name: description" form. Only the first is used.

## 5. Changes since an older build

If the user gave an older build, find each ability that matters by name in both files with Grep and compare the damage block. Flag an ability whose description damage changed while its damage fields didn't, since the damage fields win. Flag one that was in the older build and is gone, since consumers keep it as it was.

## Report

Group findings by cause, not by rule, and name each ability with its levels. Put first what fails the import, then what will be read wrongly, then what is carried over or ambiguous. Prefer fixes that use fields the build already has over new ones. For example, "5 per shard" should be `damageValues: [5]` with an `attacks` entry that repeats the index (`[[0,0,0,0,0,0,0,0,0,0]]`) instead of `damageString`, and the count of shards should be a stat.
