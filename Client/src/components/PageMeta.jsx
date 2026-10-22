import { useLocation } from 'react-router';

// Canonical links name this domain even when the site is reached through another one, such as
// Railway's, so search engines list only towerhub.io.
const siteUrl = 'https://towerhub.io';
const siteTitle = 'TowerHub — The Arkheron Database';
const siteDescription = 'TowerHub is the Arkheron database and community hub, with every eternal\'s lore, set bonus, '
  + 'items and abilities, kept up to date with each patch.';

// React moves these into the document head and takes them out when the page unmounts.
// index.html has no description of its own, because React would add this one beside it rather
// than replace it.
export function PageMeta({ title, description = siteDescription, noIndex = false }) {
  const { pathname } = useLocation();
  // Points every spelling of the address, such as a trailing slash or a query string, at one URL.
  const canonicalPath = pathname.replace(/\/+$/, '') || '/';

  return (
    <>
      <title>{title ? `${title} — TowerHub` : siteTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={`${siteUrl}${canonicalPath}`} />
      {noIndex && <meta name="robots" content="noindex" />}
    </>
  );
}
