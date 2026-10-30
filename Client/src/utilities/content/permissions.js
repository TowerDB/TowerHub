// What the signed-in user can do, as the API's CurrentUser decides it, so the client hides what the
// API would refuse. Banned users only read.

// An admin posts TowerHub's own news (as TowerHub Official, so no username is needed), reviews
// reports and bans users.
export function isAdmin(user) {
  return Boolean(user?.role === 'Admin' && !user.isBanned);
}

// Builds and comments carry the author's username, so they need one.
export function canPublish(user) {
  return Boolean(user?.username && !user.isBanned);
}

// Creators and admins write guides.
export function canWriteGuides(user) {
  return Boolean((user?.role === 'Creator' || user?.role === 'Admin') && !user.isBanned);
}

// No one reports their own work. A report has no byline, so no username is needed.
export function canReport(user, authorId) {
  return Boolean(user && !user.isBanned && user.id !== authorId);
}
