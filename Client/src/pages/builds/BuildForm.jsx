import PublishIcon from '@mui/icons-material/Publish';
import { Box, Button, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { BuildWarnings } from '../../components/builds/BuildWarnings';
import { ConfirmDialog } from '../../components/dialogs/ConfirmDialog';
import { api } from '../../utilities/api/api';
import { consumableSlots, gearSlots, maxNameLength, maxSummaryLength } from '../../utilities/game/builds';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useTheme } from '../../utilities/hooks/useTheme';
import { ItemAutocomplete } from './ItemAutocomplete';
import { TagPicker } from './TagPicker';

const slots = [...gearSlots, ...consumableSlots];

// Publishes a build, or edits the given one. Either way, saving locks it to the current patch.
export function BuildForm({ build, onSaved, onCancel }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { items } = useAppContext();
  const initial = toFormValues(build);
  const [name, setName] = useState(initial.name);
  const [tags, setTags] = useState(initial.tags);
  const [loadout, setLoadout] = useState(initial.loadout);
  const [summary, setSummary] = useState(initial.summary);
  const [isSaving, setIsSaving] = useState(false);
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
  const isOutOfDate = Boolean(build)
    && (
      build.changes.length > 0
      || build.unavailableItems.length > 0
      || build.outOfRotationItems.length > 0
    );
  const isChanged = name !== initial.name
    || summary !== initial.summary
    || tags.join() !== initial.tags.join()
    || slots.some(({ key }) => loadout[key] !== initial.loadout[key]);
  const isLoadoutReady = slots.every((slot) => (
    getOptions(slot)?.some((item) => item.slug === loadout[slot.key])
  ));
  const canSave = name.trim() && summary.trim() && isLoadoutReady && !isSaving;

  // The items in the game that fit the slot, or null until the game data loads. A weapon already
  // in the other weapon slot isn't offered again.
  function getOptions({ key, slot }) {
    const otherWeapon = key === 'firstWeapon'
      ? loadout.secondWeapon
      : key === 'secondWeapon' ? loadout.firstWeapon : null;
    return items?.filter((item) => item.slot === slot && item.slug !== otherWeapon) ?? null;
  }

  async function save() {
    setIsSaving(true);
    const contents = {
      name: name.trim(),
      summary: summary.trim(),
      tags,
      crownSlug: loadout.crown,
      amuletSlug: loadout.amulet,
      firstWeaponSlug: loadout.firstWeapon,
      secondWeaponSlug: loadout.secondWeapon,
      anchorSlug: loadout.anchor,
      consumableSlug: loadout.consumable,
    };

    try {
      const saved = build
        ? await api.builds.update(build.id, contents)
        : await api.builds.create(contents);
      onSaved(saved);
    }
    catch {
      setIsSaving(false);
    }
  }

  return (
    <Box component="section" aria-labelledby="editor-heading" sx={styles.root}>
      <Typography variant="h1" id="editor-heading" sx={styles.heading}>
        {build ? 'Edit your build' : 'Publish a build'}
      </Typography>
      <Stack sx={styles.fields}>
        {
          isOutOfDate && (
            <Box sx={styles.notice}>
              <Typography variant="body2" sx={styles.noticeText}>
                This build was created on patch {build.patch} and is currently outdated. Saving it
                updates it to the current patch.
              </Typography>
              <Box sx={styles.noticeChips}>
                <BuildWarnings build={build} />
              </Box>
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
        <TextField
          label="Summary"
          value={summary}
          onChange={(event) => setSummary(event.target.value)}
          required
          multiline
          minRows={6}
          helperText={`How the build plays. Plain text. ${summary.length}/${maxSummaryLength}`}
          slotProps={{ htmlInput: { maxLength: maxSummaryLength } }}
        />
        <Box sx={styles.actions}>
          <Button
            onClick={save}
            variant="contained"
            disabled={!canSave}
            loading={isSaving}
            loadingPosition="start"
            startIcon={<PublishIcon />}
            sx={styles.button}
          >
            {build ? 'Save changes' : 'Publish'}
          </Button>
          <Button
            onClick={() => (isChanged ? setIsConfirmingDiscard(true) : onCancel())}
            sx={[styles.button, styles.cancel]}
          >
            Cancel
          </Button>
        </Box>
      </Stack>
      <ConfirmDialog
        open={isConfirmingDiscard}
        title="Discard changes?"
        message="You have changes that haven't been saved."
        confirmLabel="Discard"
        onConfirm={onCancel}
        onCancel={() => setIsConfirmingDiscard(false)}
      />
    </Box>
  );
}

function ItemCollection({ group, getOptions, loadout, current, onChange }) {
  return group.map((slot) => (
    <ItemAutocomplete
      key={slot.key}
      label={slot.label}
      minimumCharacters={slot.minimumCharacters}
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
    summary: build?.summary ?? '',
  };
}

function getStyles(theme) {
  return {
    root: {
      maxWidth: theme.breakpoints.values.md,
    },
    heading: {
      mb: { xs: 2, md: 3 },
    },
    fields: {
      gap: 3,
    },
    notice: {
      display: 'flex',
      flexDirection: { xs: 'column', sm: 'row' },
      alignItems: { xs: 'flex-start', sm: 'center' },
      gap: 1.5,
      p: 2,
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    noticeText: {
      color: theme.palette.text.secondary,
    },
    noticeChips: {
      display: 'flex',
      flexShrink: 0,
      gap: 1,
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
    actions: {
      display: 'flex',
      flexDirection: { xs: 'column', sm: 'row' },
      gap: 2,
    },
    button: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
    cancel: {
      ml: { sm: 'auto' },
    },
  };
}
