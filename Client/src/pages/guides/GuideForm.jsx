import { cloneElement } from 'react';
import { ArticleForm } from '../../components/articles/ArticleForm';
import { ArticleHeader } from '../../components/articles/ArticleHeader';
import { api } from '../../utilities/api/api';
import { canUseRichMarkdown } from '../../utilities/content/permissions';
import { ArticleContext } from '../../utilities/context/articleContext';
import { useArticle } from '../../utilities/hooks/useArticle';
import { useCurrentUser } from '../../utilities/hooks/useCurrentUser';
import { useToast } from '../../utilities/hooks/useToast';
import { GuideAutocomplete } from './GuideAutocomplete';
import { GuideThumbnailPicker } from './GuideThumbnailPicker';
import {
  getSectionTitles,
  getSubcategories,
  guideCategories,
  guideTemplates,
} from './templates/guideTemplates';

export function GuideForm({ guide, category, subcategory, onSaved, onDraftSaved, onCancel }) {
  const showToast = useToast();
  const { user } = useCurrentUser();
  const fixedTemplate = guideTemplates.find((template) => template.value === subcategory);
  const fixedCategory = category ?? fixedTemplate?.category;
  // Only an admin chooses a category, and an admin is never restricted.
  const isRestricted = fixedCategory === 'Community' && !canUseRichMarkdown(user);
  const form = useArticle(guide, {
    sectionTitles: fixedTemplate && getSectionTitles(fixedTemplate),
    isRestricted,
  });
  const chosenCategory = fixedCategory ?? form.values.category;
  const subcategories = getSubcategories(chosenCategory);
  const template = fixedTemplate ?? (
    subcategories.length === 1
      ? subcategories[0]
      : subcategories.find(({ value }) => value === form.values.subcategory)
  );
  const isDraft = Boolean(guide && !guide.isPublished);

  async function publish() {
    const saved = guide
      ? await api.guides.update(guide.slug, form.contents)
      : await api.guides.create({
          ...form.contents,
          category: template.category,
          template: template.value,
        });
    onSaved(saved);
  }

  async function saveDraft() {
    const saved = guide
      ? await api.guides.saveDraft(guide.slug, form.contents)
      : await api.guides.createDraft({
          ...form.contents,
          category: template.category,
          template: template.value,
        });
    showToast('Draft saved. Find it under My Drafts on your profile.', 'success');
    onDraftSaved(saved);
  }

  return (
    <ArticleContext value={form}>
      <ArticleForm
        heading={guide ? (isDraft ? 'Edit your draft' : 'Edit your guide') : 'Write a guide'}
        saveLabel={guide?.isPublished ? 'Save changes' : 'Publish'}
        markdown={form.body}
        isChanged={form.isChanged}
        canSaveDraft={form.hasContent}
        isRestricted={isRestricted}
        validate={form.validate}
        Header={
          (
            <GuideHeader
              canChooseCategory={!category && !fixedTemplate}
              subcategories={fixedTemplate ? [] : subcategories}
              onChoose={form.clearBody}
            />
          )
        }
        Body={
          template && cloneElement(template.Template, { key: template.value })
        }
        onInsertEmbed={form.insertEmbed}
        onFormat={form.formatBody}
        onSave={publish}
        onSaveDraft={guide?.isPublished ? undefined : saveDraft}
        onCancel={onCancel}
      />
    </ArticleContext>
  );
}

function GuideHeader({ canChooseCategory, subcategories, onChoose }) {
  return (
    <ArticleHeader summaryHint="Shown on the guide's card and under its title.">
      {
        canChooseCategory && (
          <GuideAutocomplete
            name="category"
            label="Category"
            hint="Can't be changed later"
            options={guideCategories}
            onChoose={onChoose}
          />
        )
      }
      {
        subcategories.length > 1 && (
          <GuideAutocomplete
            name="subcategory"
            label="Subcategory"
            hint="Sets the sections you'll write"
            options={subcategories}
            onChoose={onChoose}
          />
        )
      }
      <GuideThumbnailPicker />
    </ArticleHeader>
  );
}
