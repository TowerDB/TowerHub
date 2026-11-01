import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, setErrorHandler, setSignedOutHandler } from './api';

const errorMessage = 'Something went wrong. Try again later.';

function stubFetch(response) {
  vi.stubGlobal('fetch', vi.fn(() => response));
}

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the body as JSON and resolves to the response', async () => {
    stubFetch(Promise.resolve(Response.json({ id: 7 }, { status: 201 })));

    const result = await api.guides.create({ title: 'Ravah 101' });

    expect(result).toEqual({ id: 7 });
    expect(fetch).toHaveBeenCalledWith('/api/guides', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title":"Ravah 101"}',
    });
  });

  it('reads with the signal it is given', async () => {
    stubFetch(Promise.resolve(Response.json({ eternals: [] })));
    const { signal } = new AbortController();

    expect(await api.game.get(signal)).toEqual({ eternals: [] });
    expect(fetch).toHaveBeenCalledWith('/api/system/gamedata', { signal });
  });

  it('resolves to null for a response with no content', async () => {
    stubFetch(Promise.resolve(new Response(null, { status: 204 })));

    expect(await api.guides.remove(7)).toBeNull();
  });

  it('throws the API\'s reason for refusing', async () => {
    stubFetch(Promise.resolve(Response.json({ detail: 'That eternal doesn\'t exist.' }, { status: 400 })));

    await expect(api.guides.create({}))
      .rejects.toMatchObject({ message: 'That eternal doesn\'t exist.', status: 400 });
  });

  it('throws the first validation error', async () => {
    stubFetch(Promise.resolve(Response.json(
      { title: 'One or more validation errors occurred.', errors: { Title: ['A title is 1 to 60 characters.'] } },
      { status: 400 },
    )));

    await expect(api.guides.create({})).rejects.toThrow('A title is 1 to 60 characters.');
  });

  it('throws the fallback message when the API gives no reason', async () => {
    stubFetch(Promise.resolve(new Response('Bad gateway', { status: 502 })));

    await expect(api.guides.create({})).rejects.toThrow(errorMessage);
  });

  it('shows a toast for a refusal but not for a server error', async () => {
    const showError = vi.fn();
    setErrorHandler(showError);

    stubFetch(Promise.resolve(new Response(null, { status: 400 })));
    await expect(api.guides.create({})).rejects.toThrow(errorMessage);
    expect(showError).toHaveBeenCalledWith(errorMessage);

    showError.mockClear();
    stubFetch(Promise.resolve(new Response(null, { status: 500 })));
    await expect(api.guides.create({})).rejects.toThrow(errorMessage);
    expect(showError).not.toHaveBeenCalled();

    setErrorHandler(null);
  });

  it('throws the fallback message when the request never reaches the API', async () => {
    stubFetch(Promise.reject(new TypeError('Failed to fetch')));

    await expect(api.guides.create({})).rejects.toThrow(errorMessage);
  });

  it('signs the user out and says so when a request comes back 401', async () => {
    const signOut = vi.fn();
    setSignedOutHandler(signOut);
    stubFetch(Promise.resolve(new Response(null, { status: 401 })));

    await expect(api.guides.create({}))
      .rejects.toMatchObject({ message: 'You\'re signed out. Sign in and try again.', status: 401 });
    expect(signOut).toHaveBeenCalledOnce();

    setSignedOutHandler(null);
  });
});
