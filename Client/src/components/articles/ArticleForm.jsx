import PublishIcon from '@mui/icons-material/Publish';
import SaveIcon from '@mui/icons-material/Save';
import { Box, Button, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '../dialogs/ConfirmDialog';
import { EmbedCard } from '../markdown/EmbedCard';
import { MarkdownPreview } from '../markdown/MarkdownPreview';
import { MarkdownReference } from '../markdown/MarkdownReference';
import { findUnresolvedLinks } from '../../utilities/content/links';
import { useTheme } from '../../utilities/hooks/useTheme';

export function ArticleForm({
  heading,
  saveLabel = 'Publish',
  markdown,
  isChanged,
  canSave = true,
  canSaveDraft = true,
  isRestricted = false,
  validate = () => true,
  Header,
  Body,
  onInsertEmbed,
  onSave,
  onSaveDraft,
  onCancel,
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
  const unresolvedLinks = useMemo(() => findUnresolvedLinks(markdown), [markdown]);
  const isBusy = isSaving || isSavingDraft;

  function canStart(mode) {
    const isValid = validate(mode);
    if (!isValid) {
      setIsPreviewing(false);
    }

    return isValid;
  }

  async function save() {
    if (!canStart('publish')) {
      return;
    }

    setIsSaving(true);
    try {
      await onSave();
    }
    catch {
      setIsSaving(false);
    }
  }

  async function saveDraft() {
    if (!canStart('draft')) {
      return;
    }

    setIsSavingDraft(true);
    try {
      await onSaveDraft();
      setIsSavingDraft(false);
    }
    catch {
      setIsSavingDraft(false);
    }
  }

  return (
    <Box component="section" aria-labelledby="editor-heading" sx={styles.root}>
      <Typography variant="h1" id="editor-heading" sx={styles.heading}>
        {heading}
      </Typography>
      <Box sx={styles.layout}>
        <Stack sx={styles.fields}>
          {Header}
          {
            Body && (
              <Box>
                <Tabs
                  value={isPreviewing ? 1 : 0}
                  onChange={(event, value) => setIsPreviewing(value === 1)}
                  sx={styles.tabs}
                >
                  <Tab label="Write" />
                  <Tab label="Preview" />
                </Tabs>
                {/* Stays mounted while previewing, as a guide's inputs count only when mounted. */}
                <Box hidden={isPreviewing}>{Body}</Box>
                {isPreviewing && <MarkdownPreview markdown={markdown} />}
              </Box>
            )
          }
          {
            unresolvedLinks.length > 0 && (
              <Typography variant="body2" sx={styles.warning}>
                These links and images can't be used, and will show as plain text: {unresolvedLinks.join(', ')}
              </Typography>
            )
          }
        </Stack>
        {
          Body && (
            <>
              <Stack sx={styles.reference}>
                <MarkdownReference isRestricted={isRestricted} />
                {!isRestricted && <EmbedCard onChange={onInsertEmbed} />}
              </Stack>
              <Box sx={styles.actions}>
                <Button
                  onClick={save}
                  variant="contained"
                  disabled={!canSave || isBusy}
                  loading={isSaving}
                  loadingPosition="start"
                  startIcon={<PublishIcon />}
                  sx={styles.button}
                >
                  {saveLabel}
                </Button>
                {
                  onSaveDraft && (
                    <Button
                      onClick={saveDraft}
                      variant="outlined"
                      disabled={!canSaveDraft || isBusy}
                      loading={isSavingDraft}
                      loadingPosition="start"
                      startIcon={<SaveIcon />}
                      sx={styles.button}
                    >
                      Save draft
                    </Button>
                  )
                }
                <Button
                  onClick={() => (isChanged ? setIsConfirmingDiscard(true) : onCancel())}
                  sx={[styles.button, styles.cancel]}
                >
                  Cancel
                </Button>
              </Box>
            </>
          )
        }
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
      'maxWidth': theme.breakpoints.values.lg,
      // Keeps a section's heading clear of the sticky header when a refused save focuses it.
      '& input, & textarea': {
        scrollMarginTop: `calc(${theme.tokens.layout.headerHeight}px + ${theme.spacing(8)})`,
      },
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
