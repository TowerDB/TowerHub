import { TextField } from '@mui/material';
import { ArticleForm } from '../../components/articles/ArticleForm';
import { ArticleHeader } from '../../components/articles/ArticleHeader';
import { api } from '../../utilities/api/api';
import { markdownHint } from '../../utilities/content/articles';
import { ArticleContext } from '../../utilities/context/articleContext';
import { useArticle } from '../../utilities/hooks/useArticle';
import { useArticleSection } from '../../utilities/hooks/useArticleSection';

export function NewsForm({ article, onSaved, onCancel }) {
  const form = useArticle(article);

  async function save() {
    const saved = article
      ? await api.news.update(article.id, form.contents)
      : await api.news.create(form.contents);
    onSaved(saved);
  }

  return (
    <ArticleContext value={form}>
      <ArticleForm
        heading={article ? 'Edit the post' : 'Post news'}
        saveLabel={article ? 'Save changes' : 'Publish'}
        markdown={form.body}
        isChanged={form.isChanged}
        validate={form.validate}
        Header={
          <ArticleHeader summaryHint="Shown on the article's card. Published as TowerHub Official." />
        }
        Body={<NewsBody />}
        onInsertEmbed={form.insertEmbed}
        onFormat={form.formatBody}
        onSave={save}
        onCancel={onCancel}
      />
    </ArticleContext>
  );
}

function NewsBody() {
  const { field } = useArticleSection('body', { hint: markdownHint, required: true, isBody: true });

  return (
    <TextField
      {...field}
      label="Body"
      fullWidth
      multiline
      maxRows={12}
      slotProps={{ inputLabel: { shrink: true } }}
    />
  );
}
