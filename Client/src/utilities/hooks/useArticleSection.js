import { useContext, useEffect, useRef } from 'react';
import { ArticleContext } from '../context/articleContext';
import { draftInputs } from './useArticle';

const noValidators = [];
const trimmed = [(text) => text.trim()];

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
