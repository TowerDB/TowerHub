import { useNavigate } from 'react-router';
import { PageMeta } from '../../components/layout/PageMeta';
import { StackSkeleton } from '../../components/skeletons/StackSkeleton';
import { isAdmin } from '../../utilities/content/permissions';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { NotFoundPage } from '../errors/NotFoundPage';
import { NewsForm } from './NewsForm';

export function NewNewsArticlePage() {
  const navigate = useNavigate();
  const { user, isLoading } = useCurrentUser();

  return (
    <>
      <PageMeta title="Post news" noIndex />
      {
        isLoading
          ? <StackSkeleton heights={[7, 10, 35]} label="Loading the editor" />
          : isAdmin(user)
            ? (
                <NewsForm
                  onSaved={(saved) => navigate(`/news/${saved.slug}`)}
                  onCancel={() => navigate('/news')}
                />
              )
            : <NotFoundPage />
      }
    </>
  );
}
