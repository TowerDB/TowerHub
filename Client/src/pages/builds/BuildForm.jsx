import { Box, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { ArticleForm } from '../../components/articles/ArticleForm';
import { BuildWarnings } from '../../components/builds/BuildWarnings';
import { api } from '../../utilities/api/api';
import { markdownHint } from '../../utilities/content/articles';
import { canUseRichMarkdown } from '../../utilities/content/permissions';
import { ArticleContext } from '../../utilities/context/articleContext';
import { consumableSlots, gearSlots, maxNameLength, maxSummaryLength } from '../../utilities/game/builds';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useArticle } from '../../utilities/hooks/useArticle';
import { useArticleSection } from '../../utilities/hooks/useArticleSection';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';
import { ItemAutocomplete } from './ItemAutocomplete';
import { TagPicker } from './TagPicker';

const slots = [...gearSlots, ...consumableSlots];

// Publishes a build, or edits the given one. Either way, saving locks it to the current patch.
export function BuildForm({ build, onSaved, onCancel }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { items } = useAppContext();
  const { user } = useCurrentUser();
  const isRestricted = !canUseRichMarkdown(user);
  const initial = toFormValues(build);
  const form = useArticle(build && { body: build.summary }, { isRestricted });
  const [name, setName] = useState(initial.name);
  const [tags, setTags] = useState(initial.tags);
  const [loadout, setLoadout] = useState(initial.loadout);
  const isOutOfDate = Boolean(build)
    && (
      build.changes.length > 0
      || build.unavailableItems.length > 0
      || build.outOfRotationItems.length > 0
    );
  const isChanged = form.isChanged
    || name !== initial.name
    || tags.join() !== initial.tags.join()
    || slots.some(({ key }) => loadout[key] !== initial.loadout[key]);
  const isLoadoutReady = slots.every((slot) => (
    getOptions(slot)?.some((item) => item.slug === loadout[slot.key])
  ));
  const canSave = name.trim() && form.hasContent && isLoadoutReady;

  // The items in the game that fit the slot, or null until the game data loads. A weapon already
  // in the other weapon slot isn't offered again.
  function getOptions({ key, slot }) {
    const otherWeapon = key === 'firstWeapon'
      ? loadout.secondWeapon
      : key === 'secondWeapon' ? loadout.firstWeapon : null;
    return items?.filter((item) => item.slot === slot && item.slug !== otherWeapon) ?? null;
  }

  async function save() {
    const contents = {
      name: name.trim(),
      summary: form.body,
      tags,
      crownSlug: loadout.crown,
      amuletSlug: loadout.amulet,
      firstWeaponSlug: loadout.firstWeapon,
      secondWeaponSlug: loadout.secondWeapon,
      anchorSlug: loadout.anchor,
      consumableSlug: loadout.consumable,
    };
    const saved = build
      ? await api.builds.update(build.id, contents)
      : await api.builds.create(contents);
    onSaved(saved);
  }

  return (
    <ArticleContext value={form}>
      <ArticleForm
        heading={build ? 'Edit your build' : 'Publish a build'}
        saveLabel={build ? 'Save changes' : 'Publish'}
        markdown={form.body}
        isChanged={isChanged}
        canSave={canSave}
        isRestricted={isRestricted}
        validate={form.validate}
        Header={
          (
            <>
              {
                isOutOfDate && (
                  <Box sx={styles.notice}>
                    <Typography variant="body2" sx={styles.noticeText}>
                      This build was created on patch {build.patch} and is currently outdated.
                      Saving it updates it to the current patch.
                    </Typography>
                    <BuildWarnings build={build} />
                  </Box>
                )
              }
              <TextField
                label="Name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                autoFocus
                helperText={`${name.length}/${maxNameLength}`}
                slotProps={{ htmlInput: { maxLength: maxNameLength } }}
              />
              <TagPicker value={tags} onChange={setTags} />
              <Box component="fieldset" sx={styles.loadout}>
                <Typography component="legend" variant="h2" sx={styles.legend}>Loadout</Typography>
                <Typography variant="overline" component="h3">Gear</Typography>
                <Box sx={styles.pickers}>
                  <ItemCollection
                    group={gearSlots}
                    getOptions={getOptions}
                    loadout={loadout}
                    current={build?.loadout}
                    onChange={setLoadout}
                  />
                </Box>
                <Typography variant="overline" component="h3" sx={styles.subheading}>Consumables</Typography>
                <Box sx={styles.pickers}>
                  <ItemCollection
                    group={consumableSlots}
                    getOptions={getOptions}
                    loadout={loadout}
                    current={build?.loadout}
                    onChange={setLoadout}
                  />
                </Box>
              </Box>
            </>
          )
        }
        Body={<BuildSummary />}
        onInsertEmbed={form.insertEmbed}
        onFormat={form.formatBody}
        onSave={save}
        onCancel={onCancel}
      />
    </ArticleContext>
  );
}

// Saved as `Builds.Summary`, with no heading of its own, as the build's page gives it one.
function BuildSummary() {
  const { field } = useArticleSection('body', {
    hint: `How the build plays. ${markdownHint}`,
    maxLength: maxSummaryLength,
    required: true,
    isBody: true,
  });

  return (
    <TextField
      {...field}
      label="Summary"
      fullWidth
      multiline
      maxRows={12}
      slotProps={{ inputLabel: { shrink: true }, htmlInput: { maxLength: maxSummaryLength } }}
    />
  );
}

function ItemCollection({ group, getOptions, loadout, current, onChange }) {
  return group.map((slot) => (
    <ItemAutocomplete
      key={slot.key}
      label={slot.label}
      placeholder={slot.placeholder}
      options={getOptions(slot)}
      value={loadout[slot.key]}
      current={current?.[slot.key]}
      onChange={(slug) => onChange({ ...loadout, [slot.key]: slug })}
    />
  ));
}

// The form's starting values: the build's, or empty ones for a new build.
function toFormValues(build) {
  return {
    name: build?.name ?? '',
    tags: build?.tags ?? [],
    loadout: Object.fromEntries(slots.map(({ key }) => [key, build?.loadout[key].slug ?? ''])),
  };
}

function getStyles(theme) {
  return {
    notice: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1.5,
      p: 2,
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    noticeText: {
      color: theme.palette.text.secondary,
    },
    loadout: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
      m: 0,
      p: 0,
      border: 'none',
    },
    legend: {
      mb: 1,
      p: 0,
    },
    subheading: {
      mt: 1,
    },
    // One picker to a row on phones, two from sm up.
    pickers: {
      display: 'grid',
      gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
      gap: 2,
      pt: 1,
    },
  };
}
