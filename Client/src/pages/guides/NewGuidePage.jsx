import { useNavigate } from 'react-router';
import { PageMeta } from '../../components/layout/PageMeta';
import { StackSkeleton } from '../../components/skeletons/StackSkeleton';
import { canPublish, isAdmin } from '../../utilities/content/permissions';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { NotFoundPage } from '../errors/NotFoundPage';
import { GuideForm } from './GuideForm';

export function NewGuidePage() {
  const navigate = useNavigate();
  const { user, isLoading } = useCurrentUser();

  return (
    <>
      <PageMeta title="Write a guide" noIndex />
      {
        isLoading
          ? <StackSkeleton heights={[7, 7, 10, 35]} label="Loading the editor" />
          : canPublish(user)
            ? (
                <GuideForm
                  // Only admins start General and Eternal guides.
                  category={isAdmin(user) ? undefined : 'Community'}
                  onSaved={(saved) => navigate(`/guides/${saved.slug}`)}
                  onDraftSaved={() => navigate('/profile', { replace: true })}
                  onCancel={() => navigate('/guides')}
                />
              )
            : <NotFoundPage />
      }
    </>
  );
}
