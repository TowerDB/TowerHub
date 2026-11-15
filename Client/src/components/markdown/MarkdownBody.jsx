import { Box } from '@mui/material';
import Markdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import { HeadingRefsContext } from '../../utilities/context/headingRefsContext';
import { useTheme } from '../../utilities/hooks/useTheme';
import { resolveLink } from '../../utilities/content/links';
import { remarkEmbeds } from '../../utilities/content/remarkEmbeds';
import { MarkdownAbility } from './MarkdownAbility';
import { MarkdownCode } from './MarkdownCode';
import { MarkdownCodeBlock } from './MarkdownCodeBlock';
import { MarkdownHeading } from './MarkdownHeading';
import { MarkdownImage } from './MarkdownImage';
import { MarkdownBuild } from './MarkdownBuild';
import { MarkdownLink } from './MarkdownLink';
import { MarkdownItem } from './MarkdownItem';
import { MarkdownList } from './MarkdownList';
import { MarkdownMechanic } from './MarkdownMechanic';
import { MarkdownOrnament } from './MarkdownOrnament';
import { MarkdownParagraph } from './MarkdownParagraph';
import { MarkdownQuote } from './MarkdownQuote';
import { MarkdownRule } from './MarkdownRule';
import { MarkdownTable } from './MarkdownTable';

const components = {
  'p': MarkdownParagraph,
  'h1': (props) => <MarkdownHeading {...props} level={1} />,
  'h2': (props) => <MarkdownHeading {...props} level={2} />,
  'h3': (props) => <MarkdownHeading {...props} level={3} />,
  'h4': (props) => <MarkdownHeading {...props} level={4} />,
  'h5': (props) => <MarkdownHeading {...props} level={5} />,
  'h6': (props) => <MarkdownHeading {...props} level={6} />,
  'a': MarkdownLink,
  'img': MarkdownImage,
  'ul': MarkdownList,
  'ol': (props) => <MarkdownList {...props} ordered />,
  'blockquote': MarkdownQuote,
  'table': MarkdownTable,
  'hr': MarkdownRule,
  'ornament-rule': MarkdownOrnament,
  'code': MarkdownCode,
  'pre': MarkdownCodeBlock,
  'item-embed': MarkdownItem,
  'build-embed': MarkdownBuild,
  'mechanic-embed': MarkdownMechanic,
  'ability-embed': MarkdownAbility,
};

// `headingRefs` is an optional ref whose Map the headings fill, so a caller can scroll to one.
export function MarkdownBody({ markdown, headingRefs = null }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <HeadingRefsContext value={headingRefs}>
      <Box sx={styles.root}>
        <Markdown
          remarkPlugins={[remarkGfm, remarkBreaks, remarkEmbeds]}
          urlTransform={resolveLink}
          components={components}
        >
          {markdown || ''}
        </Markdown>
      </Box>
    </HeadingRefsContext>
  );
}

function getStyles(theme) {
  return {
    root: {
      'color': theme.palette.text.secondary,
      // Long unbroken text, such as a URL, wraps rather than widen the page.
      'overflowWrap': 'break-word',
      '& > :first-child': {
        mt: 0,
      },
      '& > :last-child': {
        mb: 0,
      },
      '& strong': {
        color: theme.palette.text.primary,
        fontWeight: 600,
      },
    },
  };
}
