import { useContext } from 'react';
import { AppContext } from '../appContext';

export function useAppContext() {
  const appContext = useContext(AppContext);
  if (!appContext) {
    throw new Error('useAppContext must be used inside an AppProvider.');
  }

  return appContext;
}
