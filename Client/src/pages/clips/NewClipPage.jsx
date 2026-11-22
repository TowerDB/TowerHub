import { Box } from '@mui/material';
import { useNavigate } from 'react-router';
import { PageMeta } from '../../components/layout/PageMeta';
import { StackSkeleton } from '../../components/skeletons/StackSkeleton';
import { canPublish } from '../../utilities/content/permissions';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { NotFoundPage } from '../errors/NotFoundPage';
import { SectionHubPage } from '../hubs/SectionHubPage';
import { ClipForm } from './ClipForm';
import { ClipRules } from './ClipRules';

const title = 'Submit a clip';
const description = 'Clips submitted this week are voted on the next week. The most liked clip is featured on the home page.';

export function NewClipPage() {
  const styles = getStyles();
  const navigate = useNavigate();
  const { user, isLoading } = useCurrentUser();

  return (
    isLoading
      ? (
          <>
            <PageMeta title={title} description={description} noIndex />
            <StackSkeleton heights={[7, 7, 7]} label="Loading the form" />
          </>
        )
      : canPublish(user)
        ? (
            <SectionHubPage title={title} description={description} noIndex>
              <Box sx={styles.layout}>
                <Box sx={styles.form}>
                  <ClipForm onSaved={() => navigate('/clips')} onCancel={() => navigate('/clips')} />
                </Box>
                <Box sx={styles.rules}>
                  <ClipRules />
                </Box>
              </Box>
            </SectionHubPage>
          )
        : <NotFoundPage />
  );
}

function getStyles() {
  return {
    // The form beside the rules from md. On phones the rules come first, so they're read before
    // the form is filled in.
    layout: {
      display: 'grid',
      gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 3fr) minmax(0, 2fr)' },
      alignItems: 'start',
      gap: { xs: 3, md: 4 },
    },
    form: {
      order: { xs: 2, md: 1 },
    },
    rules: {
      order: { xs: 1, md: 2 },
    },
  };
}
