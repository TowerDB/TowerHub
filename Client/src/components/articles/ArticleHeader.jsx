import { Box, Stack, TextField } from '@mui/material';
import { Children } from 'react';
import { maxSummaryLength, maxTitleLength } from '../../utilities/content/articles';
import { useArticleSection } from '../../utilities/hooks/useArticleSection';

// The title and summary that head an article, over any `children`, the caller's own choices.
// They're inputs of the surrounding `ArticleContext`, and `summaryHint` is the summary's
// placeholder. Labels stay shrunk so placeholders always show.
export function ArticleHeader({ summaryHint, children }) {
  const styles = getStyles();
  const title = useArticleSection('title', { maxLength: maxTitleLength });
  const summary = useArticleSection('summary', {
    hint: summaryHint,
    maxLength: maxSummaryLength,
    required: true,
  });

  return (
    <Stack sx={styles.root}>
      <TextField
        label="Title"
        autoFocus
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { maxLength: maxTitleLength } }}
        {...title.field}
      />
      <TextField
        label="Summary"
        multiline
        minRows={2}
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { maxLength: maxSummaryLength } }}
        {...summary.field}
      />
      {
        Children.toArray(children).length > 0 && <Box sx={styles.choices}>{children}</Box>
      }
    </Stack>
  );
}

function getStyles() {
  return {
    root: {
      gap: 3,
    },
    choices: {
      'display': 'flex',
      'flexDirection': { xs: 'column', sm: 'row' },
      'alignItems': 'flex-start',
      'gap': 2,
      '& > *': {
        flex: 1,
        minWidth: 0,
      },
    },
  };
}
