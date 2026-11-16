import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionDetails, AccordionSummary, Box, Typography, useMediaQuery } from '@mui/material';
import { Fragment, useState } from 'react';
import { useTheme } from '../../utilities/hooks/useTheme';

// What MarkdownBody renders. A change to one needs the same change to the other.
const syntaxHelp = [
  ['**bold**  *italic*', 'Emphasis'],
  ['## Heading', 'Section heading (### for a subsection)'],
  ['- item', 'Bulleted list (1. for a numbered one)'],
  ['> quote', 'Block quote'],
  ['---', 'Horizontal rule'],
  ['<--->', 'Decorative divider, on a line of its own'],
  ['| Item      | Slot   |\n| --------- | ------ |\n| Ringblade | Weapon |', 'Table'],
  ['[text](/eternals/ravah)', 'Link to a page on this site'],
];

// Left out for a user who can't save these.
const richSyntaxHelp = [
  ['[text](https://www.arkheron.com)', 'Link to another site, which opens in a new tab'],
  [
    '![Caption](https://example.com/shot.png)',
    'Image, from a web address or a path on this site, with its caption below',
  ],
  ['```yt\nhttps://www.youtube.com/watch?v=dQw4w9WgXcQ\n```', 'YouTube video'],
];

// A cheat sheet for the editor's body field: a collapsible accordion on a phone, always open beside
// the form on desktop.
export function MarkdownReference({ isRestricted }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Accordion
      disableGutters
      expanded={isDesktop || isOpen}
      onChange={(event, expanded) => setIsOpen(expanded)}
      sx={styles.panel}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={styles.summary}>
        <Typography variant="body2" component="h2" sx={styles.title}>
          Markdown reference
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        <CheatSheet isRestricted={isRestricted} />
      </AccordionDetails>
    </Accordion>
  );
}

function CheatSheet({ isRestricted }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const entries = isRestricted ? syntaxHelp : [...syntaxHelp, ...richSyntaxHelp];

  return (
    <Box component="dl" sx={styles.cheatSheet}>
      {
        entries.map(([syntax, description]) => (
          <Fragment key={syntax}>
            <Box component="dt" sx={styles.syntax}>{syntax}</Box>
            <Box component="dd" sx={styles.description}>{description}</Box>
          </Fragment>
        ))
      }
    </Box>
  );
}

function getStyles(theme) {
  return {
    panel: {
      'bgcolor': theme.palette.background.paper,
      'border': `1px solid ${theme.palette.divider}`,
      'borderRadius': 1,
      '&::before': {
        display: 'none',
      },
    },
    // On desktop the panel is always open, so the summary stops acting as a toggle.
    summary: {
      minHeight: theme.spacing(5.5),
      [theme.breakpoints.up('md')]: {
        'pointerEvents': 'none',
        'mx': 2,
        'width': `calc(100% - ${theme.spacing(4)})`,
        'px': 0,
        'pt': 2,
        'pb': 1.5,
        'mb': 2,
        'borderBottom': `1px solid ${theme.palette.divider}`,
        '& .MuiAccordionSummary-content': {
          m: 0,
        },
        '& .MuiAccordionSummary-expandIconWrapper': {
          display: 'none',
        },
      },
    },
    title: {
      [theme.breakpoints.up('md')]: {
        typography: 'h4',
        color: theme.palette.primary.main,
      },
    },
    cheatSheet: {
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr)',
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
      'mb': 2,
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
