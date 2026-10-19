import { Box } from '@mui/material';
import PageMeta from '../../components/PageMeta';

// Blank, and kept out of search results, until the user page is designed.
export default function UserPage() {
  return (
    <Box component="section">
      <PageMeta noIndex />
    </Box>
  );
}
