import { api } from '../api/api';
import { useApi } from './useApi';

// Loads how a guide or build is rated, for the header's average and the box that rates it to
// share. `target` is guides or builds, and `targetId` its Id.
export function useRating(target, targetId) {
  return useApi((signal) => api.ratings.get(target, targetId, signal), `${target}/${targetId}`);
}
