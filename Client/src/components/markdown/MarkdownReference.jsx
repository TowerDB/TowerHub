import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionDetails, AccordionSummary, Box, Typography } from '@mui/material';
import { Fragment } from 'react';
import { useTheme } from '../../utilities/hooks/useTheme';

const fence = '```';

// What MarkdownBody renders. A change to one needs the same change to the other.
const syntaxHelp = [
  ['**bold**  *italic*', 'Emphasis'],
  ['## Heading', 'Section heading (### for a subsection)'],
  ['- item', 'Bulleted list (1. for a numbered one)'],
  ['> quote', 'Pull quote'],
  ['---', 'Horizontal rule'],
  ['`code`', 'Inline code'],
  [`${fence}\nShown exactly as typed\n${fence}`, 'Code block'],
  ['| Item      | Slot   |\n| --------- | ------ |\n| Ringblade | Weapon |', 'Table'],
  ['~~struck~~', 'Strikethrough'],
  ['[text](/eternals/ravah)', 'Link to a page on this site'],
  ['[text](https://www.arkheron.com)', 'Link to another site, which opens in a new tab'],
  [
    '![Caption](https://example.com/shot.png)',
    'Image, from a web address or a path on this site, with its caption below',
  ],
];

// A cheat sheet for the editor's body field.
export function MarkdownReference() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Accordion disableGutters sx={styles.root}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={styles.summary}>
        <Typography variant="body2">Markdown reference</Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Box component="dl" sx={styles.cheatSheet}>
          {
            syntaxHelp.map(([syntax, description]) => (
              <Fragment key={syntax}>
                <Box component="dt" sx={styles.syntax}>{syntax}</Box>
                <Box component="dd" sx={styles.description}>{description}</Box>
              </Fragment>
            ))
          }
        </Box>
        <Typography variant="body2" sx={styles.note}>
          Press Enter once for a line break, and twice for a new paragraph. HTML isn't rendered. It
          shows as plain text.
        </Typography>
      </AccordionDetails>
    </Accordion>
  );
}

function getStyles(theme) {
  return {
    root: {
      'bgcolor': theme.palette.background.paper,
      'border': `1px solid ${theme.palette.divider}`,
      'borderRadius': 1,
      '&::before': {
        display: 'none',
      },
    },
    summary: {
      minHeight: theme.spacing(5.5),
    },
    cheatSheet: {
      display: 'grid',
      gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'auto minmax(0, 1fr)' },
      columnGap: 4,
      rowGap: { md: 2 },
      m: 0,
      color: theme.palette.text.secondary,
      typography: 'body2',
    },
    // Keeps a multi-line entry, such as a table, on its own lines, while letting a long line wrap
    // on a phone.
    syntax: {
      color: theme.palette.text.primary,
      fontFamily: theme.tokens.fonts.mono,
      whiteSpace: 'pre-wrap',
      overflowWrap: 'anywhere',
    },
    description: {
      'mt': 0.5,
      'mb': { xs: 2, md: 0 },
      'mx': 0,
      '&:last-of-type': {
        mb: 0,
      },
    },
    note: {
      mt: 2,
      color: theme.palette.text.secondary,
    },
  };
}
