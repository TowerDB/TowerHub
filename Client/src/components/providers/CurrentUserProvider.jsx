import { useCallback, useEffect, useMemo } from 'react';
import { api, setSignedOutHandler } from '../../utilities/api/api';
import { CurrentUserContext } from '../../utilities/context/currentUserContext';
import { useApi } from '../../utilities/hooks/useApi';
import { clearSignedInHint, hasSignedInHint } from '../../utilities/signedInHint';

function loadCurrentUser(signal) {
  return hasSignedInHint() ? api.users.me(signal) : Promise.resolve(null);
}

// Loads who's signed in once and shares it, so the header and the profile page agree.
export function CurrentUserProvider({ children }) {
  const { data: user, isLoading, setData: setUser } = useApi(loadCurrentUser);

  useEffect(() => {
    setSignedOutHandler(() => {
      // The session ended, so stop asking until the next sign-in sets the hint again.
      clearSignedInHint();
      setUser(null);
    });
    return () => setSignedOutHandler(null);
  }, [setUser]);

  const signOut = useCallback(async () => {
    try {
      await api.auth.logout();
      setUser(null);
    }
    catch {
      // The failure is already shown, and the user stays signed in.
    }
  }, [setUser]);

  // Resolves to false when someone already has the username, and throws if it can't be saved
  // for any other reason.
  const saveUsername = useCallback(async (username) => {
    try {
      setUser(await api.users.setUsername(username));
      return true;
    }
    catch (error) {
      if (error.status === 409) {
        return false;
      }
      throw error;
    }
  }, [setUser]);

  // Shows the earned badge beside the user's name, or none for a null id. Throws if it can't be
  // saved.
  const saveBadge = useCallback(async (badgeId) => {
    setUser(await api.users.setBadge(badgeId));
  }, [setUser]);

  const value = useMemo(
    () => ({ user, isLoading, signOut, saveUsername, saveBadge }),
    [user, isLoading, signOut, saveUsername, saveBadge],
  );

  return <CurrentUserContext value={value}>{children}</CurrentUserContext>;
}
