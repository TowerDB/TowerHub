import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { clearSignedInHint } from './src/utilities/signedInHint';

// Signed in as far as the hint goes, so the current user is requested. A 401 clears it.
beforeEach(() => {
  document.cookie = 'towerhub.signedin=1; path=/';
});

afterEach(() => {
  clearSignedInHint();
  cleanup();
});
