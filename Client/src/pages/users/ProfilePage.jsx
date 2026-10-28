import { Box } from '@mui/material';
import { PageMeta } from '../../components/layout/PageMeta';
import { ProfileHeader } from '../../components/profile/ProfileHeader';
import { UserFeeds } from '../../components/profile/UserFeeds';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';

// Private, so it's never indexed.
export function ProfilePage() {
  const styles = getStyles();
  const { user } = useCurrentUser();

  return (
    <Box component="section" sx={styles.root}>
      <PageMeta title="Profile" noIndex />
      {
        user && (
          <>
            <ProfileHeader user={user} />
            {/* Publishing needs a username, so without one there's nothing to show. */}
            {user.username && <UserFeeds username={user.username} isMine />}
          </>
        )
      }
    </Box>
  );
}

function getStyles() {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 3,
    },
  };
}
