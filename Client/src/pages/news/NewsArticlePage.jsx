import { Box } from '@mui/material';
import PageMeta from '../../components/PageMeta';

// Blank, and kept out of search results, until the news article page is designed.
export default function NewsArticlePage() {
  return (
    <Box component="section">
      <PageMeta noIndex />
    </Box>
  );
}
