import { useApi } from './useApi';

export function useEternal(slug) {
  return useApi(`/api/eternals/${slug}`, {
    errorMessage: 'This eternal couldn\'t be loaded. Try again later.',
  });
}
