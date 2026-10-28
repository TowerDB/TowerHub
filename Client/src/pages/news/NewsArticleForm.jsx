import { ArticleForm } from '../../components/articles/ArticleForm';
import { api } from '../../utilities/api/api';

// Writes a new post or edits one of TowerHub's own, which the API publishes as TowerHub Official.
export function NewsArticleForm({ article, onSaved, onCancel }) {
  async function save(contents) {
    const saved = article
      ? await api.news.update(article.id, contents)
      : await api.news.create(contents);
    onSaved(saved);
  }

  return (
    <ArticleForm
      article={article}
      heading={article ? 'Edit the post' : 'Post news'}
      summaryHint="Shown on the article's card. Published as TowerHub Official."
      onSave={save}
      onCancel={onCancel}
    />
  );
}
