// The real domain. Until latitudemaps.com points at this site, the site runs
// on a vercel.app address and asks search engines not to index it, so it
// doesn't compete with the live Shopify store in Google.
export const LIVE_HOSTS = ['latitudemaps.com', 'www.latitudemaps.com'];

export function isLiveSite(site?: URL): boolean {
  return Boolean(site && LIVE_HOSTS.includes(site.hostname));
}

/** The page's clean address: no ".html", no trailing slash ("/products/colorado"). */
export function cleanPath(pathname: string): string {
  const path = pathname.replace(/(\/index)?\.html$/, '').replace(/\/+$/, '');
  return path || '/';
}
