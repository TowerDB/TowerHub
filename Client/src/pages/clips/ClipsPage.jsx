import { Box } from '@mui/material';
import { CreateButton } from '../../components/buttons/CreateButton';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { SectionHubPage } from '../hubs/SectionHubPage';
import { ClipStandings } from './ClipStandings';
import { ClipVote } from './ClipVote';

// Clip of the Week: this week's vote on last week's clips, with last week's top 10 beside it. The
// tab and link previews still name the feature, which the heading alone doesn't.
export function ClipsPage() {
  const styles = getStyles();
  const { user } = useCurrentUser();

  return (
    <SectionHubPage
      title="This week's vote"
      description="Vote on this week's clips. The most liked clip is featured on the home page."
      metaTitle="Clip of the Week"
      metaDescription="Vote on this week's clips and submit yours for next week's vote. The most liked clip is featured on the home page."
      actions={
        user && !user.isBanned && <CreateButton to="/clips/new" label="Submit a clip" usernameHint="submit a clip" />
      }
    >
      <Box sx={styles.root}>
        <ClipVote />
        <ClipStandings />
      </Box>
    </SectionHubPage>
  );
}

function getStyles() {
  return {
    // The vote with the top 10 beside it from md, and under it on phones.
    root: {
      display: 'grid',
      gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 2fr) minmax(0, 1fr)' },
      alignItems: 'start',
      gap: { xs: 4, md: 3 },
    },
  };
}
