export const maxTitleLength = 60;
export const maxSummaryLength = 300;

export function canWriteGuides(user) {
  return user?.role === 'Creator' || user?.role === 'Admin';
}
