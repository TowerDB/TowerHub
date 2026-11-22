import { api } from '../api/api';

// What this browser has reported, as `${userId}/${target}/${id}`.
const storageKey = 'towerhub.reports';

// As many as the API puts on a page of the feed.
export const reportPageSize = 20;

// The reports API's target for a comment, by the comments API's target.
export const commentReportTargets = {
  news: 'NewsComments',
  guides: 'GuideComments',
  builds: 'BuildComments',
};

const commentDeletion = 'Delete this comment? Its replies go with it. This can\'t be undone.';

// How the admins' feed shows each kind of report, by the API's ReportTarget. Guides and builds
// link to their page, and a clip plays in the feed. `remove` deletes the guide, build, comment or
// clip itself, and `deletion` asks first.
export const reportKinds = {
  Guides: {
    label: 'Guide',
    noun: 'guide',
    getPath: (item) => `/guides/${item.slug}`,
    remove: (item) => api.guides.remove(item.slug),
    deletion: (item) => `Delete "${item.text}"? Its comments go with it. This can't be undone.`,
  },
  Builds: {
    label: 'Build',
    noun: 'build',
    getPath: (item) => `/builds/${item.slug}`,
    remove: (item) => api.builds.remove(item.id),
    deletion: (item) => `Delete "${item.text}"? Its comments go with it. This can't be undone.`,
  },
  NewsComments: {
    label: 'Comment on news',
    noun: 'comment',
    getPath: null,
    remove: (item) => api.comments.remove('news', item.commentTargetId, item.id),
    deletion: () => commentDeletion,
  },
  GuideComments: {
    label: 'Comment on a guide',
    noun: 'comment',
    getPath: null,
    remove: (item) => api.comments.remove('guides', item.commentTargetId, item.id),
    deletion: () => commentDeletion,
  },
  BuildComments: {
    label: 'Comment on a build',
    noun: 'comment',
    getPath: null,
    remove: (item) => api.comments.remove('builds', item.commentTargetId, item.id),
    deletion: () => commentDeletion,
  },
  Clips: {
    label: 'Clip',
    noun: 'clip',
    getPath: null,
    remove: (item) => api.clips.remove(item.id),
    deletion: (item) => `Delete "${item.text}"? Its votes go with it. This can't be undone.`,
  },
};

// Whether this browser has sent the user's report already, so the button isn't offered again.
export function hasReported(user, target, id) {
  return Boolean(user) && readReported().includes(toEntry(user, target, id));
}

export function markReported(user, target, id) {
  try {
    const entries = [...readReported(), toEntry(user, target, id)];
    localStorage.setItem(storageKey, JSON.stringify(entries));
  }
  catch {
    // Storage is full or turned off, so the button comes back after a reload. The API still
    // counts the report once.
  }
}

function readReported() {
  try {
    const entries = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(entries) ? entries : [];
  }
  catch {
    return [];
  }
}

function toEntry(user, target, id) {
  return `${user.id}/${target}/${id}`;
}
