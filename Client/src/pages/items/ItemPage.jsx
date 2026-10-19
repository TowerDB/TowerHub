import { Box } from '@mui/material';
import PageMeta from '../../components/PageMeta';

// Blank, and kept out of search results, until the item page is designed.
export default function ItemPage() {
  return (
    <Box component="section">
      <PageMeta noIndex />
    </Box>
  );
}
