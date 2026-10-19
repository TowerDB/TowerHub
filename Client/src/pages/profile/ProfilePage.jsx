import { Box } from '@mui/material';
import PageMeta from '../../components/PageMeta';

// Intentionally blank until the profile page is designed. It's private, so it's never indexed.
export default function ProfilePage() {
  return (
    <Box component="section">
      <PageMeta title="Profile" noIndex />
    </Box>
  );
}
