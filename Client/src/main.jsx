import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { App } from './App';
import { routes } from './routes';

const router = createBrowserRouter(routes);

// A deploy replaces the hashed chunks an open tab still points at, so reload once to get the new
// ones.
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();

  try {
    if (sessionStorage.getItem('chunkReload') === '1') {
      return;
    }

    sessionStorage.setItem('chunkReload', '1');
  }
  catch {
    return;
  }

  window.location.reload();
});

setTimeout(() => {
  try {
    sessionStorage.removeItem('chunkReload');
  }
  catch {
    // Storage is unavailable, so there is nothing to clear.
  }
}, 10000);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App router={router} />
  </StrictMode>,
);
