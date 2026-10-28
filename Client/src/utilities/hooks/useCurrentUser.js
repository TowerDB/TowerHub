import { useContext } from 'react';
import { CurrentUserContext } from '../context/currentUserContext';

export function useCurrentUser() {
  const currentUser = useContext(CurrentUserContext);
  if (!currentUser) {
    throw new Error('useCurrentUser must be used inside a CurrentUserProvider.');
  }

  return currentUser;
}
