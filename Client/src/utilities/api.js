const genericError = 'Something went wrong. Try again later.';

let onError = null;

// ToastProvider registers the function that shows a failed request's message.
export function setErrorHandler(handler) {
  onError = handler;
}

// A failed request shows its message through the error handler, then throws it so the caller can
// reset its state. `expected` lists statuses the caller handles itself, which show nothing, and
// an aborted request shows nothing either.
async function request(path, { method, body, signal, expected = [] }) {
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  }
  catch {
    throw fail(new Error(genericError), signal, expected);
  }

  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    const error = new Error(getErrorDetails(problem) ?? genericError);
    error.status = response.status;
    throw fail(error, signal, expected);
  }

  return response.status === 204 ? null : response.json();
}

function fail(error, signal, expected) {
  if (!signal?.aborted && !expected.includes(error.status)) {
    onError?.(error.message);
  }

  return error;
}

function getErrorDetails(problem) {
  return problem?.detail ?? Object.values(problem?.errors ?? {})[0]?.[0] ?? null;
}

export const api = {
  eternals: {
    list: (signal) => request('/api/eternals', {
      signal,
    }),
    get: (slug, signal) => request(`/api/eternals/${slug}`, {
      signal,
    }),
    changelog: (slug, signal) => request(`/api/eternals/${slug}/changelog`, {
      signal,
    }),
  },

  guides: {
    // The newest guides first, without their bodies.
    list: (take, signal) => request(`/api/guides?take=${take}`, {
      signal,
    }),
    get: (id, signal) => request(`/api/guides/${id}`, {
      signal,
      expected: [404],
    }),
    // Each resolves to the saved guide.
    create: (guide) => request('/api/guides', {
      method: 'POST',
      body: guide,
    }),
    update: (id, guide) => request(`/api/guides/${id}`, {
      method: 'PUT',
      body: guide,
    }),
    remove: (id) => request(`/api/guides/${id}`, {
      method: 'DELETE',
    }),
  },

  users: {
    // Refuses with a 401 for a visitor who isn't signed in.
    me: (signal) => request('/api/users/me', {
      signal,
      expected: [401],
    }),
    // Refuses with a 409 when someone already has the username, which the form shows itself.
    setUsername: (username) => request('/api/users/me/username', {
      method: 'PUT',
      body: { username },
      expected: [409],
    }),
  },

  auth: {
    logout: () => request('/api/auth/logout', {
      method: 'POST',
    }),
  },
};
