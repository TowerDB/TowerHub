export const maxTitleLength = 120;
export const maxSummaryLength = 300;

export function canWriteGuides(user) {
  return user?.role === 'Creator' || user?.role === 'Admin';
}
