import { MenuItem, TextField } from '@mui/material';
import { useState } from 'react';
import { ArticleForm } from '../../components/articles/ArticleForm';
import { api } from '../../utilities/api/api';
import { useAppContext } from '../../utilities/hooks/useAppContext';

const general = 'General';

export function GuideForm({ guide, onSaved, onCancel }) {
  const { eternals } = useAppContext();
  const eternalOptions = eternals ?? (guide?.eternal ? [guide.eternal] : []);
  const initialEternalSlug = guide?.eternal?.slug ?? general;
  const [eternalSlug, setEternalSlug] = useState(initialEternalSlug);

  async function save(contents) {
    const withEternal = { ...contents, eternalSlug: eternalSlug === general ? null : eternalSlug };
    const saved = guide
      ? await api.guides.update(guide.id, withEternal)
      : await api.guides.create(withEternal);
    onSaved(saved);
  }

  return (
    <ArticleForm
      article={guide}
      heading={guide ? 'Edit your guide' : 'Write a guide'}
      summaryHint="Shown on the guide's card and under its title."
      hasOtherChanges={eternalSlug !== initialEternalSlug}
      onSave={save}
      onCancel={onCancel}
    >
      <TextField
        select
        label="Topic"
        value={eternalSlug}
        onChange={(event) => setEternalSlug(event.target.value)}
        helperText="Shown on the guide's card. Choose General for a guide that isn't about one eternal."
      >
        <MenuItem value={general}>General</MenuItem>
        {
          eternalOptions.map((eternal) => (
            <MenuItem key={eternal.slug} value={eternal.slug}>{eternal.name}</MenuItem>
          ))
        }
      </TextField>
    </ArticleForm>
  );
}
