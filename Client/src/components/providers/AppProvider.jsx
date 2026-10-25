import { useMemo } from 'react';
import { api } from '../../utilities/api';
import { AppContext } from '../../utilities/appContext';
import { useApi } from '../../utilities/hooks/useApi';

export function AppProvider({ children }) {
  const { data, isLoading } = useApi(api.game.get);

  const value = useMemo(
    () => ({
      eternals: data?.eternals ?? null,
      items: data?.items ?? null,
      isLoading,
    }),
    [data, isLoading],
  );

  return <AppContext value={value}>{children}</AppContext>;
}
