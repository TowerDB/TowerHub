import { useContext, useEffect, useRef } from 'react';
import { ArticleContext } from '../context/articleContext';
import { draftInputs } from './useArticle';

const noValidators = [];
const trimmed = [(text) => text.trim()];

// One input of a guide's or news article's form: the title, the summary, a choice or a part of the
// body. It counts towards the form only while mounted. `hint` is its placeholder, as only an error
// and the count go under it. `required` is needed to publish, and the title and choices are needed
// to save at all (`draftInputs`). `isBody` makes its text part of the body, under `heading` when
// there is one.
// `sanitizers` run in order on the text before it's checked or saved, and each of `validators`
// gets that text and returns what's wrong with it, or ''. Both lists must keep their identity.
//
// `field` is props for a TextField, with `setValue` for an input that doesn't send an event. An
// input that isn't spread from `field` must pass `field.inputRef` to its input, to be focused when
// a save is refused.
export function useArticleSection(name, {
  hint = '',
  maxLength,
  required = false,
  isBody = false,
  heading,
  sanitizers = trimmed,
  validators = noValidators,
} = {}) {
  const form = useContext(ArticleContext);
  if (!form) {
    throw new Error('useArticleSection must be used inside a ArticleContext.');
  }

  const { values, errors, register, change, recordLatestFocus } = form;
  const inputRef = useRef(null);
  const value = values[name] ?? '';
  const error = errors[name] ?? '';
  const count = maxLength && `${value.length}/${maxLength}`;

  useEffect(() => (
    register({
      name,
      inputRef,
      maxLength,
      required,
      isBody,
      heading,
      sanitizers,
      validators,
    })
  ), [
    register,
    name,
    maxLength,
    required,
    isBody,
    heading,
    sanitizers,
    validators,
  ]);

  return {
    setValue: (text) => change(name, text),
    field: {
      inputRef,
      value,
      onChange: (event) => change(name, event.target.value),
      onFocus: isBody ? (event) => recordLatestFocus(name, event.target) : undefined,
      required: required || draftInputs.includes(name),
      error: Boolean(error),
      placeholder: hint,
      helperText: [error, count].filter(Boolean).join(' '),
    },
  };
}
