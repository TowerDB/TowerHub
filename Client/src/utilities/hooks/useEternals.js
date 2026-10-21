import { useApi } from './useApi';

export function useEternals() {
  return useApi('/api/eternals', {
    errorMessage: 'The eternals couldn\'t be loaded. Try again later.',
  });
}
