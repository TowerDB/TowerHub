import { Avatar, Box, Typography } from '@mui/material';
import { NewGuideButton } from '../../components/guides/NewGuideButton';
import { PageMeta } from '../../components/PageMeta';
import { UsernameForm } from '../../components/profile/UsernameForm';
import { canWriteGuides } from '../../utilities/guides';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useTheme } from '../../utilities/hooks/useTheme';

// Private, so it's never indexed.
export function ProfilePage() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { user } = useCurrentUser();

  return (
    <Box component="section" sx={styles.root}>
      <PageMeta title="Profile" noIndex />
      {
        user && (
          <>
            <Box sx={styles.header}>
              {/* Steam serves the avatar, and no-referrer keeps the page's address from it. */}
              <Avatar
                src={user.avatarUrl}
                alt={user.username ?? 'Your avatar'}
                slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
                sx={styles.avatar}
              />
              {
                user.username
                  ? <Typography variant="h1" sx={styles.username}>{user.username}</Typography>
                  : <UsernameForm />
              }
            </Box>
          </>
        )
      }
      {canWriteGuides(user) && <NewGuideButton />}
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: 3,
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      width: '100%',
    },
    avatar: {
      flexShrink: 0,
      width: theme.spacing(10),
      height: theme.spacing(10),
      border: `1px solid ${theme.tokens.colors.borderStrong}`,
    },
    username: {
      overflowWrap: 'anywhere',
    },
  };
}
