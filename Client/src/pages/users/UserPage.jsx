import { Box } from '@mui/material';
import { PageMeta } from '../../components/layout/PageMeta';

// Blank, and kept out of search results, until the user page is designed.
export function UserPage() {
  return (
    <Box component="section">
      <PageMeta noIndex />
    </Box>
  );
}
