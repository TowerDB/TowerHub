import { Box } from '@mui/material';
import PageMeta from '../../components/PageMeta';

// Blank, and kept out of search results, until the guide page is designed.
export default function GuidePage() {
  return (
    <Box component="section">
      <PageMeta noIndex />
    </Box>
  );
}
