import { Box } from '@mui/material';
import { useParams } from 'react-router';
import { PageMeta } from '../../components/layout/PageMeta';
import { BanButton } from '../../components/profile/BanButton';
import { ProfileHeader, ProfileHeaderSkeleton } from '../../components/profile/ProfileHeader';
import { UserFeeds } from '../../components/profile/UserFeeds';
import { api } from '../../utilities/api/api';
import { useApi } from '../../utilities/hooks/useApi';
import { NotFoundPage } from '../errors/NotFoundPage';

// Kept out of search results, as robots.txt keeps crawlers off /users/.
export function UserPage() {
  const styles = getStyles();
  const { id } = useParams();
  const { data: profile, error, isLoading, setData } = useApi(
    (signal) => api.users.get(id, signal),
    id,
  );

  return error?.status === 404
    ? <NotFoundPage />
    : (
        <Box component="section" sx={styles.root}>
          <PageMeta
            title={profile?.username}
            description={profile ? `Guides and builds by ${profile.username} on TowerHub.` : undefined}
            noIndex
          />
          {
            isLoading
              ? <ProfileHeaderSkeleton />
              : profile
                ? (
                    <>
                      <ProfileHeader user={profile}>
                        {profile.canBan && <BanButton user={profile} onBanned={setData} />}
                      </ProfileHeader>
                      <UserFeeds key={profile.id} username={profile.username} />
                    </>
                  )
                : null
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
