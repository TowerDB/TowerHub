import { useCallback, useEffect, useRef, useState } from 'react';
import { joinSections, splitSections } from '../content/guideSections';
import { applyFormat } from '../content/formatting';
import { insertEmbed } from '../content/links';
import { getRichMarkdownError } from '../content/markdown';

const requiredError = 'This is required.';
// What's chosen rather than written, which is no loss to leave and nothing to save.
const requiredChoices = ['category', 'subcategory'];
const choices = [...requiredChoices, 'thumbnail'];
// Needed to save even a draft, while the rest is needed only to publish.
export const draftInputs = ['title', ...requiredChoices];

// A saved article's text by input. A body with no `sectionTitles`, as news has none, stays whole,
// as the untitled section's text. Header inputs have lowercase names, as a
// section's name is its title.
function getSavedValues(article, sectionTitles) {
  if (!article) {
    return {};
  }

  const texts = sectionTitles && splitSections(article.body, sectionTitles);
  return {
    title: article.title,
    summary: article.summary,
    thumbnail: article.thumbnail ?? '',
    ...(texts ?? { body: article.body }),
  };
}

function sanitize({ name, sanitizers }, values) {
  return sanitizers.reduce((text, sanitizer) => sanitizer(text), values[name] ?? '');
}

// What's wrong with an input's text even in a draft, or '' when nothing is.
function getRuleError({ validators, isBody }, text, isRestricted) {
  const error = validators.map((validator) => validator(text)).find(Boolean);

  return error ?? (isBody && isRestricted ? getRichMarkdownError(text) : '');
}

// `isRestricted` refuses images and links off this site in the body.
export function useArticle(article, { sectionTitles, isRestricted = false } = {}) {
  const saved = getSavedValues(article, sectionTitles);
  const [values, setValues] = useState(saved);
  const [sections, setSections] = useState([]);
  const [refusedSave, setRefusedSave] = useState(null);
  const [focusRequest, setFocusRequest] = useState(null);
  const [selectionRequest, setSelectionRequest] = useState(null);
  const focusedRef = useRef(null);
  const texts = Object.fromEntries(sections.map((section) => (
    [section.name, sanitize(section, values)]
  )));
  const bodySections = sections.filter((section) => section.isBody);
  const body = joinSections(bodySections.map(({ name, heading }) => (
    { heading, text: texts[name] }
  )));
  const errors = Object.fromEntries(sections.map((section) => (
    [section.name, getError(section, refusedSave)]
  )));
  const written = sections.filter(({ name }) => !choices.includes(name));
  const isChanged = written.some(({ name }) => texts[name] !== (saved[name] ?? ''));
  const hasContent = written.some(({ name }) => texts[name]);

  const register = useCallback((section) => {
    setSections((current) => [...current, section]);

    return () => {
      setSections((current) => current.filter((other) => other !== section));
    };
  }, []);

  function getError(section, mode) {
    const text = texts[section.name];
    const isRequired = draftInputs.includes(section.name)
      || (mode === 'publish' && section.required)
      || (section === bodySections[0] && !body);

    return mode && isRequired && !text ? requiredError : getRuleError(section, text, isRestricted);
  }

  function change(name, text) {
    setValues((current) => ({ ...current, [name]: text }));
  }

  function recordLatestFocus(name, input) {
    // So an embed goes into the correct section
    focusedRef.current = { name, input };
  }

  // Empties the body, and forgets a refused save, as it was about what's gone.
  function clearBody() {
    setValues((current) => Object.fromEntries(Object.entries(current).filter(([name]) => (
      !bodySections.some((section) => section.name === name)
    ))));
    setRefusedSave(null);
  }

  // The body section last focused, or else the first, with the input to read its cursor from.
  function getTarget() {
    const focused = bodySections.find(({ name }) => name === focusedRef.current?.name);

    return { ...(focused ?? bodySections[0]), input: focused && focusedRef.current.input };
  }

  // Into the body section last focused, at its cursor, or else the end of the first. A link that
  // wouldn't fit the section's limit isn't inserted, as cutting it short would break it. The kind
  // is item, mechanic, ability or build.
  function insertEmbedded(kind, slug) {
    const { name, maxLength, input } = getTarget();
    const text = insertEmbed(values[name] ?? '', input, `@${kind}:${slug}`);

    if (!(text.length > maxLength)) {
      change(name, text);
    }
  }

  // A toolbar format, at the cursor of the same section, which keeps the cursor or selection it
  // leaves. Left out when it wouldn't fit the limit.
  function formatBody(format) {
    const { name, maxLength, input, inputRef } = getTarget();
    const result = applyFormat(values[name] ?? '', input, format);

    if (!(result.text.length > maxLength)) {
      change(name, result.text);
      setSelectionRequest({ input: input ?? inputRef.current, ...result });
    }
  }

  // After the render that holds the new text, so the selection fits it.
  useEffect(() => {
    if (selectionRequest?.input) {
      selectionRequest.input.focus();
      selectionRequest.input.setSelectionRange(
        selectionRequest.selectionStart,
        selectionRequest.selectionEnd,
      );
    }
  }, [selectionRequest]);

  // After the render that shows why, so the input is visible to take focus.
  useEffect(() => {
    focusRequest?.inputRef.current?.focus();
  }, [focusRequest]);

  // Whether what's written can be saved as a 'publish' or a 'draft'. If not, shows why and focuses
  // the first input to fix.
  function validate(mode) {
    const invalid = sections.find((section) => getError(section, mode));
    setRefusedSave(invalid ? mode : null);
    setFocusRequest(invalid ? { inputRef: invalid.inputRef } : null);

    return !invalid;
  }

  return {
    values,
    errors,
    body,
    contents: { title: texts.title, summary: texts.summary, body, thumbnail: texts.thumbnail },
    isChanged,
    hasContent,
    register,
    change,
    recordLatestFocus,
    clearBody,
    insertEmbed: insertEmbedded,
    formatBody,
    validate,
  };
}
