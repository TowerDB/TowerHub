import CodeIcon from '@mui/icons-material/Code';
import DataObjectIcon from '@mui/icons-material/DataObject';
import FormatBoldIcon from '@mui/icons-material/FormatBold';
import FormatItalicIcon from '@mui/icons-material/FormatItalic';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import FormatQuoteIcon from '@mui/icons-material/FormatQuote';
import HorizontalRuleIcon from '@mui/icons-material/HorizontalRule';
import ImageIcon from '@mui/icons-material/Image';
import InsertLinkIcon from '@mui/icons-material/InsertLink';
import LaunchIcon from '@mui/icons-material/Launch';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import TableChartIcon from '@mui/icons-material/TableChart';
import TitleIcon from '@mui/icons-material/Title';
import YouTubeIcon from '@mui/icons-material/YouTube';
import { Box, Button, Typography } from '@mui/material';
import { formats } from '../../utilities/content/formatting';
import { useTheme } from '../../utilities/hooks/useTheme';

// What MarkdownBody renders. A change to one needs the same change to the other.
const buttons = [
  { label: 'Bold', format: formats.bold, Icon: FormatBoldIcon },
  { label: 'Italic', format: formats.italic, Icon: FormatItalicIcon },
  { label: 'Subheading', format: formats.subheading, Icon: TitleIcon },
  { label: 'Bullets', format: formats.bullets, Icon: FormatListBulletedIcon },
  { label: 'Code', format: formats.code, Icon: CodeIcon },
  { label: 'Quote', format: formats.quote, Icon: FormatQuoteIcon },
  { label: 'Code block', format: formats.codeBlock, Icon: DataObjectIcon },
  { label: 'Rule', format: formats.rule, Icon: HorizontalRuleIcon },
  { label: 'Divider', format: formats.divider, Icon: MoreHorizIcon },
  { label: 'Table', format: formats.table, Icon: TableChartIcon },
  { label: 'TowerHub link', format: formats.link, Icon: InsertLinkIcon },
];

// Left out for a user who can't save these.
const richButtons = [
  { label: 'Off-site link', format: formats.externalLink, Icon: LaunchIcon },
  { label: 'Image', format: formats.image, Icon: ImageIcon },
  { label: 'YouTube', format: formats.video, Icon: YouTubeIcon },
];

// Buttons that write Markdown at the body's cursor. Off while previewing, as the body is hidden.
export function MarkdownToolbar({ isRestricted, disabled, onFormat }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const entries = isRestricted ? buttons : [...buttons, ...richButtons];

  return (
    <Box sx={styles.root}>
      <Typography variant="h4" component="h2" sx={styles.title}>
        Formatting
      </Typography>
      <Box sx={styles.buttons}>
        {
          entries.map(({ label, format, Icon }) => (
            <Button
              key={label}
              variant="outlined"
              disabled={disabled}
              startIcon={<Icon />}
              onClick={() => onFormat(format)}
              sx={styles.button}
            >
              {label}
            </Button>
          ))
        }
      </Box>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      p: 2,
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    title: {
      mb: 1,
      color: theme.palette.primary.main,
    },
    buttons: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: 1,
    },
    button: {
      'minHeight': theme.spacing(theme.tokens.layout.buttonHeight),
      'justifyContent': 'flex-start',
      'color': theme.palette.text.primary,
      '&:hover': {
        color: theme.palette.primary.main,
      },
    },
  };
}
