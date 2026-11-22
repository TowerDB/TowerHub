const genericError = 'Something went wrong. Try again later.';
const signedOutError = 'You\'re signed out. Sign in and try again.';

let onError = null;
let onSignedOut = null;

// ToastProvider registers the function that shows a failed request's message.
export function setErrorHandler(handler) {
  onError = handler;
}

// CurrentUserProvider registers the function that signs the user out when a request comes back
// 401, so the header never shows someone as signed in after their session has ended.
export function setSignedOutHandler(handler) {
  onSignedOut = handler;
}

// A failed request shows its message through the error handler, then throws it so the caller can
// reset its state. `expected` lists statuses the caller handles itself, which show nothing, and
// an aborted request shows nothing either. A server error (5xx) shows nothing, as the user can't
// act on it.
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
    const isSignedOut = response.status === 401;
    if (isSignedOut) {
      onSignedOut?.();
    }

    const problem = await response.json().catch(() => null);
    const fallback = isSignedOut ? signedOutError : genericError;
    const error = new Error(getErrorDetails(problem) ?? fallback);
    error.status = response.status;
    throw fail(error, signal, expected);
  }

  return response.status === 204 ? null : response.json();
}

function fail(error, signal, expected) {
  const isServerError = error.status >= 500;
  if (!signal?.aborted && !isServerError && !expected.includes(error.status)) {
    onError?.(error.message);
  }

  return error;
}

function getErrorDetails(problem) {
  return problem?.detail ?? Object.values(problem?.errors ?? {})[0]?.[0] ?? null;
}

export const api = {
  game: {
    // The eternals and items as of the latest patch, without their version history.
    get: (signal) => request('/api/system/gamedata', {
      signal,
    }),
    // Eternals, items, guides, builds and news whose name contains the text, a few of each.
    search: (text, signal) => request(`/api/system/search?q=${encodeURIComponent(text)}`, {
      signal,
    }),
  },

  eternals: {
    changelog: (slug, signal) => request(`/api/eternals/${encodeURIComponent(slug)}/changelog`, {
      signal,
    }),
  },

  items: {
    // A page of items, by slot then name, as { items, total }, where total counts every page. An
    // item must have every mechanic chosen. Filters that aren't set are left out.
    list: ({ search, slot, eternal, mechanics = [], page, pageSize }, signal) => {
      const query = new URLSearchParams(
        Object.entries({ search: search?.trim(), slot, eternal, page, pageSize })
          .filter(([, value]) => value),
      );
      mechanics.forEach((mechanic) => query.append('mechanics', mechanic));
      return request(`/api/items?${query}`, {
        signal,
      });
    },
    changelog: (slug, signal) => request(`/api/items/${encodeURIComponent(slug)}/changelog`, {
      signal,
    }),
  },

  mechanics: {
    // Every glossary term as { name, definition }, ordered by name.
    list: (signal) => request('/api/mechanics', {
      signal,
    }),
    // One glossary term by its slug as { name, definition }; a 404 is for the caller to handle.
    get: (slug, signal) => request(`/api/mechanics/${encodeURIComponent(slug)}`, {
      signal,
      expected: [404],
    }),
  },

  guides: {
    // A page of guides in the sort's order, without their bodies, as { items, total }, where total
    // counts every page. The category is general, eternal, community or an eternal's slug, and the
    // author is a username. Filters that aren't set are left out.
    list: ({ search, category, author, sort, page, pageSize }, signal) => {
      const query = Object.entries(
        { search: search?.trim(), category, author, sort, page, pageSize },
      ).filter(([, value]) => value);
      return request(`/api/guides?${new URLSearchParams(query)}`, {
        signal,
      });
    },
    // Up to 10 usernames of those who have published a guide, containing the search, in
    // alphabetical order.
    authors: (search, signal) => request(
      `/api/guides/authors?${new URLSearchParams({ search: search.trim() })}`,
      { signal },
    ),
    // The signed-in user's drafts, most recently saved first, listed like guides.
    drafts: (signal) => request('/api/guides/drafts', {
      signal,
    }),
    get: (slug, signal) => request(`/api/guides/${encodeURIComponent(slug)}`, {
      signal,
      expected: [404],
    }),
    // Each resolves to the saved guide. Updating a draft publishes it.
    create: (guide) => request('/api/guides', {
      method: 'POST',
      body: guide,
    }),
    update: (slug, guide) => request(`/api/guides/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      body: guide,
    }),
    createDraft: (guide) => request('/api/guides/drafts', {
      method: 'POST',
      body: guide,
    }),
    saveDraft: (slug, guide) => request(`/api/guides/drafts/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      body: guide,
    }),
    remove: (slug) => request(`/api/guides/${encodeURIComponent(slug)}`, {
      method: 'DELETE',
    }),
  },

  builds: {
    // A page of builds in the sort's order, as { items, total }, where total counts every page. A
    // build must have every tag chosen, eternal and item are slugs, and the author is a username.
    // Filters that aren't set are left out.
    list: ({ search, tags = [], eternal, item, author, sort, page, pageSize }, signal) => {
      const query = new URLSearchParams(
        Object.entries({ search: search?.trim(), eternal, item, author, sort, page, pageSize })
          .filter(([, value]) => value),
      );
      tags.forEach((tag) => query.append('tags', tag));
      return request(`/api/builds?${query}`, {
        signal,
      });
    },
    // Up to 10 usernames of those who have published a build, containing the search, in
    // alphabetical order.
    authors: (search, signal) => request(
      `/api/builds/authors?${new URLSearchParams({ search: search.trim() })}`,
      { signal },
    ),
    // The build with its items as of its patch, what has changed since, and the items no longer
    // in the game.
    get: (slug, signal) => request(`/api/builds/${encodeURIComponent(slug)}`, {
      signal,
      expected: [404],
    }),
    // Each resolves to the saved build, locked to the current patch.
    create: (build) => request('/api/builds', {
      method: 'POST',
      body: build,
    }),
    update: (id, build) => request(`/api/builds/${id}`, {
      method: 'PUT',
      body: build,
    }),
    remove: (id) => request(`/api/builds/${id}`, {
      method: 'DELETE',
    }),
  },

  news: {
    // A page of articles in the sort's order, without their bodies, as { items, total }, where
    // total counts every page. Filters that aren't set are left out. Top is ignored, as news has no
    // ratings.
    list: ({ search, category, sort, page, pageSize }, signal) => {
      const query = Object.entries({ search: search?.trim(), category, sort, page, pageSize })
        .filter(([, value]) => value);
      return request(`/api/news?${new URLSearchParams(query)}`, {
        signal,
      });
    },
    // Refuses with a 404 for an article that doesn't exist, which the page shows itself.
    get: (slug, signal) => request(`/api/news/${encodeURIComponent(slug)}`, {
      signal,
      expected: [404],
    }),
    // Each resolves to the saved article, published as TowerHub Official whichever admin wrote it.
    // Only TowerHub's own articles can be updated or removed, never Steam's announcements.
    create: (article) => request('/api/news', {
      method: 'POST',
      body: article,
    }),
    update: (id, article) => request(`/api/news/${id}`, {
      method: 'PUT',
      body: article,
    }),
    remove: (id) => request(`/api/news/${id}`, {
      method: 'DELETE',
    }),
  },

  // `target` is news, guides or builds, and `targetId` the article's, guide's or build's Id.
  comments: {
    // One page of the target's top-level comments, newest first, as { items, total, count }. Each
    // item is { comment, replies, replyCount }, with the first replies. `count` is every comment
    // on the target, replies included.
    list: (target, targetId, page, signal) => request(`/api/comments/${target}/${targetId}?page=${page}`, {
      signal,
    }),
    // The next replies to a top-level comment, after the first `skip` of them.
    replies: (target, targetId, id, skip) => request(
      `/api/comments/${target}/${targetId}/${id}/replies?skip=${skip}`,
      {},
    ),
    // Resolves to the saved comment. `parentId` is null for a top-level comment.
    create: (target, targetId, { body, parentId }) => request(`/api/comments/${target}/${targetId}`, {
      method: 'POST',
      body: { body, parentId },
    }),
    update: (target, targetId, id, body) => request(`/api/comments/${target}/${targetId}/${id}`, {
      method: 'PUT',
      body: { body },
    }),
    // Resolves to { removed }: the comment and every reply that answered it, loaded or not.
    remove: (target, targetId, id) => request(`/api/comments/${target}/${targetId}/${id}`, {
      method: 'DELETE',
    }),
  },

  // `target` is guides or builds.
  ratings: {
    // { average, count, mine, canRate }, where average is null until someone rates.
    get: (target, targetId, signal) => request(`/api/ratings/${target}/${targetId}`, {
      signal,
    }),
    // Sets the signed-in user's rating, 1 to 5, and resolves to the new summary.
    set: (target, targetId, value) => request(`/api/ratings/${target}/${targetId}`, {
      method: 'PUT',
      body: { value },
    }),
  },

  // Clip of the Week. Each clip is { id, title, platform, videoId, submitterId, submitter,
  // submitterBadge, likes }. Weeks turn over at midnight UTC at the end of Sunday.
  clips: {
    // The most liked clip of the round that closed last week, or null when none got a like.
    featured: (signal) => request('/api/clips/featured', {
      signal,
    }),
    // This week's round, of the clips submitted last week, as { endsAt, clipCount, queue }: how
    // many clips it has, and those the signed-in user has yet to rate or report, shuffled.
    queue: (signal) => request('/api/clips/queue', {
      signal,
    }),
    // The top 10 of the round that closed last week, most liked first, the same for everyone.
    previousStandings: (signal) => request('/api/clips/previous/standings', {
      signal,
    }),
    // Replaces the user's clip for this week. Refuses with a 409 when the video is another clip.
    submit: ({ title, link }) => request('/api/clips/submission', {
      method: 'PUT',
      body: { title, link },
    }),
    // A rating is final. Refuses with a 409 when the user has rated the clip already, which the
    // queue skips past.
    rate: (id, isLiked) => request(`/api/clips/${id}/rating`, {
      method: 'POST',
      body: { isLiked },
      expected: [409],
    }),
    // Admins only. Takes its ratings and reports with it.
    remove: (id) => request(`/api/clips/${id}`, {
      method: 'DELETE',
    }),
  },

  // `target` is the API's ReportTarget: Guides, Builds, NewsComments, GuideComments,
  // BuildComments or Clips, and `id` the guide's, build's, comment's or clip's Id.
  reports: {
    // Admins only. A page of what users have reported, most reported first, as { items, total }.
    list: (page, signal) => request(`/api/reports?page=${page}`, {
      signal,
    }),
    // A user's report counts once, however often they send it.
    create: (target, id) => request(`/api/reports/${target.toLowerCase()}/${id}`, {
      method: 'POST',
    }),
    // Admins only. Deletes every report of it, and leaves it as it is.
    dismiss: (target, id) => request(`/api/reports/${target.toLowerCase()}/${id}`, {
      method: 'DELETE',
    }),
  },

  users: {
    // Refuses with a 401 for a visitor who isn't signed in.
    me: (signal) => request('/api/users/me', {
      signal,
      expected: [401],
    }),
    // Anyone's username and avatar. Refuses with a 404 for a user who doesn't exist or has no
    // username, which the page shows itself.
    get: (id, signal) => request(`/api/users/${encodeURIComponent(id)}`, {
      signal,
      expected: [404],
    }),
    // Refuses with a 409 when someone already has the username, which the form shows itself.
    setUsername: (username) => request('/api/users/me/username', {
      method: 'PUT',
      body: { username },
      expected: [409],
    }),
    // Shows one of the user's earned badges beside their name, or none for a null id. Resolves to
    // the updated current user.
    setBadge: (badgeId) => request('/api/users/me/badge', {
      method: 'PUT',
      body: { badgeId },
    }),
    // Admins only. Deletes nothing but what's asked for, all at once with the ban.
    ban: (id, { deleteCommentsAndRatings, deleteGuidesAndBuilds }) => request(`/api/users/${encodeURIComponent(id)}/ban`, {
      method: 'POST',
      body: { deleteCommentsAndRatings, deleteGuidesAndBuilds },
    }),
  },

  auth: {
    logout: () => request('/api/auth/logout', {
      method: 'POST',
    }),
  },
};
