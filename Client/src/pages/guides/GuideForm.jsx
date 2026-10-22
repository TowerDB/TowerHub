import PublishIcon from '@mui/icons-material/Publish';
import { Box, Button, MenuItem, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { MarkdownBody } from '../../components/markdown/MarkdownBody';
import { MarkdownReference } from '../../components/markdown/MarkdownReference';
import { api } from '../../utilities/api';
import { maxSummaryLength, maxTitleLength } from '../../utilities/guides';
import { useApi } from '../../utilities/hooks/useApi';
import { useTheme } from '../../utilities/hooks/useTheme';
import { findUnresolvedLinks } from '../../utilities/links';

const general = 'General';

export function GuideForm({ guide, onSaved, onCancel }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { data: eternals } = useApi(api.eternals.list);
  const eternalOptions = eternals ?? (guide?.eternal ? [guide.eternal] : []);
  const [title, setTitle] = useState(guide?.title ?? '');
  const [eternalSlug, setEternalSlug] = useState(guide?.eternal?.slug ?? general);
  const [summary, setSummary] = useState(guide?.summary ?? '');
  const [body, setBody] = useState(guide?.body ?? '');
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
  const unresolvedLinks = useMemo(() => findUnresolvedLinks(body), [body]);
  const isChanged = title !== (guide?.title ?? '')
    || eternalSlug !== (guide?.eternal?.slug ?? general)
    || summary !== (guide?.summary ?? '')
    || body !== (guide?.body ?? '');
  const canSave = title.trim() && summary.trim() && body.trim() && !isSaving;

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
          label="Eternal"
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
              ? (
                  <Box sx={styles.preview}>
                    {
                      body.trim()
                        ? <MarkdownBody markdown={body} />
                        : <Typography variant="body2" sx={styles.emptyPreview}>Nothing to preview yet.</Typography>
                    }
                  </Box>
                )
              : (
                  <TextField
                    label="Body"
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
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
        <MarkdownReference />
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
    tabs: {
      mb: 2,
      borderBottom: `1px solid ${theme.palette.divider}`,
    },
    // As tall as the body field, so switching tabs doesn't move what's below.
    preview: {
      minHeight: theme.spacing(40),
      p: 2,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    emptyPreview: {
      color: theme.palette.text.secondary,
      fontStyle: 'italic',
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
      minHeight: theme.spacing(5.5),
    },
    cancel: {
      ml: { sm: 'auto' },
    },
  };
}
