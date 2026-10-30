import { useNavigate } from 'react-router';
import { PageMeta } from '../../components/layout/PageMeta';
import { StackSkeleton } from '../../components/skeletons/StackSkeleton';
import { canWriteGuides } from '../../utilities/content/permissions';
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
          : canWriteGuides(user) && user.username
            ? <GuideForm onSaved={(saved) => navigate(`/guides/${saved.id}`)} onCancel={() => navigate('/guides')} />
            : <NotFoundPage />
      }
    </>
  );
}
