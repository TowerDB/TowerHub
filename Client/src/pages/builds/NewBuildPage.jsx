import { useNavigate } from 'react-router';
import { PageMeta } from '../../components/layout/PageMeta';
import { StackSkeleton } from '../../components/skeletons/StackSkeleton';
import { canPublish } from '../../utilities/content/permissions';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { NotFoundPage } from '../errors/NotFoundPage';
import { BuildForm } from './BuildForm';

export function NewBuildPage() {
  const navigate = useNavigate();
  const { user, isLoading } = useCurrentUser();

  return (
    <>
      <PageMeta title="Publish a build" noIndex />
      {
        isLoading
          ? <StackSkeleton heights={[7, 5, 30, 20]} label="Loading the editor" />
          : canPublish(user)
            ? <BuildForm onSaved={(saved) => navigate(`/builds/${saved.slug}`)} onCancel={() => navigate('/builds')} />
            : <NotFoundPage />
      }
    </>
  );
}
