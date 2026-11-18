import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import PublishIcon from '@mui/icons-material/Publish';
import SaveIcon from '@mui/icons-material/Save';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import {
  Box,
  Button,
  ButtonBase,
  Stack,
  Typography,
  alpha,
} from '@mui/material';
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '../dialogs/ConfirmDialog';
import { EmbedCard } from '../markdown/EmbedCard';
import { MarkdownPreview } from '../markdown/MarkdownPreview';
import { MarkdownToolbar } from '../markdown/MarkdownToolbar';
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
  onFormat,
  onSave,
  onSaveDraft,
  onCancel,
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
  const unresolvedLinks = useMemo(() => findUnresolvedLinks(markdown), [markdown]);
  const isBusy = isSaving || isSavingDraft;

  // On a phone the cards are a drawer, which closes once used so the text shows.
  function closeAfter(action) {
    return (...args) => {
      action(...args);
      setIsDrawerOpen(false);
    };
  }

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
              <Box
                onClick={() => setIsDrawerOpen(false)}
                sx={[styles.backdrop, isDrawerOpen && styles.backdropOpen]}
              />
              <Box sx={styles.slot}>
                <Box sx={[styles.reference, isDrawerOpen && styles.referenceOpen]}>
                  <ButtonBase
                    aria-expanded={isDrawerOpen}
                    onClick={() => setIsDrawerOpen(!isDrawerOpen)}
                    sx={styles.handle}
                  >
                    <Typography variant="h4" component="span">Tools</Typography>
                    <ExpandLessIcon
                      sx={[styles.handleIcon, isDrawerOpen && styles.handleIconOpen]}
                    />
                  </ButtonBase>
                  <Stack sx={styles.cards}>
                    <MarkdownToolbar
                      isRestricted={isRestricted}
                      disabled={isPreviewing}
                      onFormat={closeAfter(onFormat)}
                    />
                    <EmbedCard onChange={closeAfter(onInsertEmbed)} />
                    <Button
                      variant="outlined"
                      startIcon={isPreviewing ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      onClick={closeAfter(() => setIsPreviewing(!isPreviewing))}
                      aria-pressed={isPreviewing}
                      sx={[styles.button, styles.preview, isPreviewing && styles.previewing]}
                    >
                      {isPreviewing ? 'Previewing' : 'Preview'}
                    </Button>
                  </Stack>
                </Box>
              </Box>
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
  const referenceWidth = theme.spacing(45);

  return {
    root: {
      'maxWidth': theme.breakpoints.values.lg,
      // Room for the drawer's handle below the buttons.
      'pb': { xs: `calc(${theme.spacing(8)} + env(safe-area-inset-bottom))`, md: 0 },
      // Keeps a section's heading clear of the sticky header when a refused save focuses it.
      '& input, & textarea': {
        scrollMarginTop: `calc(${theme.tokens.layout.headerHeight}px + ${theme.spacing(8)})`,
      },
    },
    layout: {
      display: 'grid',
      gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: `minmax(0, 1fr) ${referenceWidth}` },
      columnGap: 4,
      rowGap: 3,
      alignItems: 'start',
      // The extra height of a tall reference goes to the last row, below the buttons.
      gridTemplateRows: { md: 'auto 1fr' },
    },
    // Holds the cards' place beside the form from md up. On a phone it's empty.
    slot: {
      display: { xs: 'contents', md: 'block' },
      gridColumn: { md: 2 },
      gridRow: { md: '1 / span 2' },
      // As tall as the form, so the sticky cards inside stop at its end, short of the footer.
      alignSelf: { md: 'stretch' },
    },
    // A drawer from the bottom of the screen on a phone, a column beside the form from md up.
    reference: {
      'position': { xs: 'fixed', md: 'sticky' },
      'top': { md: `calc(${theme.tokens.layout.headerHeight}px + ${theme.spacing(3)})` },
      'left': { xs: 0, md: 'auto' },
      'right': { xs: 0, md: 'auto' },
      'bottom': { xs: 0, md: 'auto' },
      'maxHeight': {
        md: `calc(100dvh - ${theme.tokens.layout.headerHeight}px - ${theme.spacing(6)})`,
      },
      'zIndex': { xs: theme.zIndex.drawer, md: 'auto' },
      'overflowY': { xs: 'visible', md: 'auto' },
      'bgcolor': { xs: theme.palette.background.paper, md: 'transparent' },
      'borderTop': { xs: `1px solid ${theme.palette.divider}`, md: 'none' },
      'borderRadius': { xs: `${theme.tokens.radius.lg}px ${theme.tokens.radius.lg}px 0 0`, md: 0 },
      'pb': { xs: 'env(safe-area-inset-bottom)', md: 0 },
      // Only the handle shows until it's open.
      'translate': { xs: `0 calc(100% - ${theme.spacing(6)} - env(safe-area-inset-bottom))`, md: 'none' },
      'transition': theme.transitions.create('translate'),
      '& > :last-child': {
        visibility: { xs: 'hidden', md: 'visible' },
        transition: theme.transitions.create('visibility', {
          duration: 0,
          delay: theme.transitions.duration.standard,
        }),
      },
    },
    referenceOpen: {
      'translate': { xs: '0 0' },
      '& > :last-child': {
        visibility: 'visible',
        transitionDelay: '0s',
      },
    },
    backdrop: {
      display: 'none',
      position: 'fixed',
      inset: 0,
      zIndex: theme.zIndex.drawer - 1,
      bgcolor: alpha(theme.palette.common.black, 0.5),
    },
    backdropOpen: {
      display: { xs: 'block', md: 'none' },
    },
    handle: {
      position: 'sticky',
      top: 0,
      zIndex: 1,
      display: { xs: 'flex', md: 'none' },
      justifyContent: 'space-between',
      width: '100%',
      minHeight: theme.spacing(6),
      px: 2,
      bgcolor: theme.palette.background.paper,
      color: theme.palette.primary.main,
    },
    handleIcon: {
      transition: theme.transitions.create('rotate'),
    },
    handleIconOpen: {
      rotate: '180deg',
    },
    cards: {
      gap: 2,
      px: { xs: 2, md: 0 },
      pb: { xs: 2, md: 0 },
    },
    heading: {
      mb: { xs: 2, md: 3 },
    },
    fields: {
      gap: 3,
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
    // Keeps the button its own width in the column.
    preview: {
      alignSelf: 'flex-start',
    },
    previewing: {
      bgcolor: alpha(theme.palette.primary.main, theme.palette.action.selectedOpacity),
    },
    cancel: {
      ml: { sm: 'auto' },
    },
  };
}
