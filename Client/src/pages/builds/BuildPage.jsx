import { Box } from '@mui/material';
import PageMeta from '../../components/PageMeta';

// Blank, and kept out of search results, until the build page is designed.
export default function BuildPage() {
  return (
    <Box component="section">
      <PageMeta noIndex />
    </Box>
  );
}
