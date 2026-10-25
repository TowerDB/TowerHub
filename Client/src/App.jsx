import { RouterProvider } from 'react-router/dom';
import { AppProvider } from './components/providers/AppProvider';
import { CurrentUserProvider } from './components/providers/CurrentUserProvider';
import { ThemeProvider } from './components/providers/ThemeProvider';
import { ToastProvider } from './components/providers/ToastProvider';

export function App({ router }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AppProvider>
          <CurrentUserProvider>
            <RouterProvider router={router} />
          </CurrentUserProvider>
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
