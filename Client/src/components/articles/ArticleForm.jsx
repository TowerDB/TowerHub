import PublishIcon from '@mui/icons-material/Publish';
import { Box, Button, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { useMemo, useRef, useState } from 'react';
import { ConfirmDialog } from '../dialogs/ConfirmDialog';
import { ItemLinkCard } from '../markdown/ItemLinkCard';
import { MarkdownPreview } from '../markdown/MarkdownPreview';
import { MarkdownReference } from '../markdown/MarkdownReference';
import { maxSummaryLength, maxTitleLength } from '../../utilities/content/articles';
import { findUnresolvedLinks } from '../../utilities/content/links';
import { useTheme } from '../../utilities/hooks/useTheme';

// Writes or edits the title, summary and Markdown body that guides and news share. `children` are
// the caller's own fields, shown under the title, and `hasOtherChanges` says whether they've
// changed. `onSave` gets the trimmed contents; when it throws, the form can be saved again.
export function ArticleForm({
  article,
  heading,
  summaryHint,
  hasOtherChanges = false,
  onSave,
  onCancel,
  children,
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [title, setTitle] = useState(article?.title ?? '');
  const [summary, setSummary] = useState(article?.summary ?? '');
  const [body, setBody] = useState(article?.body ?? '');
  const bodyRef = useRef(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
  const unresolvedLinks = useMemo(() => findUnresolvedLinks(body), [body]);
  const isChanged = hasOtherChanges
    || title !== (article?.title ?? '')
    || summary !== (article?.summary ?? '')
    || body !== (article?.body ?? '');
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
    try {
      await onSave({ title: title.trim(), summary: summary.trim(), body: body.trim() });
    }
    catch {
      setIsSaving(false);
    }
  }

  return (
    <Box component="section" aria-labelledby="editor-heading" sx={styles.root}>
      <Typography variant="h1" id="editor-heading" sx={styles.heading}>
        {heading}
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
          {children}
          <TextField
            label="Summary"
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
            required
            multiline
            minRows={2}
            helperText={`${summaryHint} ${summary.length}/${maxSummaryLength}`}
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
            {article ? 'Save changes' : 'Publish'}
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
