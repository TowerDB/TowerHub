import { RouterProvider } from 'react-router/dom';
import { AppProvider } from './components/AppProvider';
import { CurrentUserProvider } from './components/CurrentUserProvider';
import { ThemeProvider } from './components/ThemeProvider';
import { ToastProvider } from './components/ToastProvider';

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
