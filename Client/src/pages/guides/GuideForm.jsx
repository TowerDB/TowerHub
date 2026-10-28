import PublishIcon from '@mui/icons-material/Publish';
import { Box, Button, MenuItem, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { useMemo, useRef, useState } from 'react';
import { ConfirmDialog } from '../../components/dialogs/ConfirmDialog';
import { ItemLinkCard } from '../../components/markdown/ItemLinkCard';
import { MarkdownPreview } from '../../components/markdown/MarkdownPreview';
import { MarkdownReference } from '../../components/markdown/MarkdownReference';
import { api } from '../../utilities/api/api';
import { maxSummaryLength, maxTitleLength } from '../../utilities/content/guides';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useTheme } from '../../utilities/hooks/useTheme';
import { findUnresolvedLinks } from '../../utilities/content/links';

const general = 'General';

export function GuideForm({ guide, onSaved, onCancel }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { eternals } = useAppContext();
  const eternalOptions = eternals ?? (guide?.eternal ? [guide.eternal] : []);
  const [title, setTitle] = useState(guide?.title ?? '');
  const [eternalSlug, setEternalSlug] = useState(guide?.eternal?.slug ?? general);
  const [summary, setSummary] = useState(guide?.summary ?? '');
  const [body, setBody] = useState(guide?.body ?? '');
  const bodyRef = useRef(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
  const unresolvedLinks = useMemo(() => findUnresolvedLinks(body), [body]);
  const isChanged = title !== (guide?.title ?? '')
    || eternalSlug !== (guide?.eternal?.slug ?? general)
    || summary !== (guide?.summary ?? '')
    || body !== (guide?.body ?? '');
  const canSave = title.trim() && summary.trim() && body.trim() && !isSaving;

  // Goes at the cursor, or the end while previewing, set off from the text around it.
  function insertItem(slug) {
    const start = bodyRef.current?.selectionStart ?? body.length;
    const end = bodyRef.current?.selectionEnd ?? body.length;
    const before = body.slice(0, start);
    const after = body.slice(end);
    const lead = before && !/\s$/.test(before) ? ' ' : '';
    const trail = after && !/^\s/.test(after) ? ' ' : '';
    setBody(`${before}${lead}@${slug}${trail}${after}`);
  }

  async function save() {
    setIsSaving(true);
    const contents = {
      title: title.trim(),
      summary: summary.trim(),
      body: body.trim(),
      eternalSlug: eternalSlug === general ? null : eternalSlug,
    };

    try {
      const saved = guide
        ? await api.guides.update(guide.id, contents)
        : await api.guides.create(contents);
      onSaved(saved);
    }
    catch {
      setIsSaving(false);
    }
  }

  return (
    <Box component="section" aria-labelledby="editor-heading" sx={styles.root}>
      <Typography variant="h1" id="editor-heading" sx={styles.heading}>
        {guide ? 'Edit your guide' : 'Write a guide'}
      </Typography>
      <Box sx={styles.layout}>
        <Stack sx={styles.fields}>
          <TextField
            label="Title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            autoFocus
            helperText={`${title.length}/${maxTitleLength}`}
            slotProps={{ htmlInput: { maxLength: maxTitleLength } }}
          />
          <TextField
            select
            label="Topic"
            value={eternalSlug}
            onChange={(event) => setEternalSlug(event.target.value)}
            helperText="Shown on the guide's card. Choose General for a guide that isn't about one eternal."
          >
            <MenuItem value={general}>General</MenuItem>
            {
              eternalOptions.map((eternal) => (
                <MenuItem key={eternal.slug} value={eternal.slug}>{eternal.name}</MenuItem>
              ))
            }
          </TextField>
          <TextField
            label="Summary"
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
            required
            multiline
            minRows={2}
            helperText={`Shown on the guide's card and under its title. ${summary.length}/${maxSummaryLength}`}
            slotProps={{ htmlInput: { maxLength: maxSummaryLength } }}
          />
          <Box>
            <Tabs
              value={isPreviewing ? 1 : 0}
              onChange={(event, value) => setIsPreviewing(value === 1)}
              sx={styles.tabs}
            >
              <Tab label="Write" />
              <Tab label="Preview" />
            </Tabs>
            {
              isPreviewing
                ? <MarkdownPreview markdown={body} />
                : (
                    <TextField
                      label="Body"
                      value={body}
                      onChange={(event) => setBody(event.target.value)}
                      inputRef={bodyRef}
                      required
                      fullWidth
                      multiline
                      minRows={12}
                      helperText="Markdown. The reference below shows what you can use."
                    />
                  )
            }
          </Box>
          {
            unresolvedLinks.length > 0 && (
              <Typography variant="body2" sx={styles.warning}>
                These links and images can't be used, and will show as plain text: {unresolvedLinks.join(', ')}
              </Typography>
            )
          }
        </Stack>
        <Stack sx={styles.reference}>
          <MarkdownReference />
          <ItemLinkCard onChange={insertItem} />
        </Stack>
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
            {guide ? 'Save changes' : 'Publish'}
          </Button>
          <Button
            onClick={() => (isChanged ? setIsConfirmingDiscard(true) : onCancel())}
            sx={[styles.button, styles.cancel]}
          >
            Cancel
          </Button>
        </Box>
      </Box>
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

function getStyles(theme) {
  return {
    root: {
      maxWidth: theme.breakpoints.values.lg,
    },
    layout: {
      display: 'grid',
      gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 360px' },
      columnGap: 4,
      rowGap: 3,
      alignItems: 'start',
      // The extra height of a tall reference goes to the last row, below the buttons.
      gridTemplateRows: { md: 'auto 1fr' },
    },
    reference: {
      gap: 2,
      [theme.breakpoints.up('md')]: {
        gridColumn: 2,
        gridRow: '1 / span 2',
      },
    },
    heading: {
      mb: { xs: 2, md: 3 },
    },
    fields: {
      gap: 3,
    },
    tabs: {
      mb: 2,
      borderBottom: `1px solid ${theme.palette.divider}`,
    },
    warning: {
      color: theme.palette.error.main,
      overflowWrap: 'anywhere',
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
