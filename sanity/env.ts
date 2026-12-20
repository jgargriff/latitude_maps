// Which Sanity project and dataset the site and Studio use.
// These are not secret (they're visible in the browser anyway). They're read from
// environment variables so they can change without code edits, with the real
// values as a fallback so the site still works if the variables aren't set.

// `import.meta.env` exists inside the website and Studio builds; scripts run without it.
const env: Record<string, string | undefined> = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

export const projectId = env.PUBLIC_SANITY_PROJECT_ID || 'mkalbu2u';
export const dataset = env.PUBLIC_SANITY_DATASET || 'production';

// The date of the Sanity API version this code was written against.
// Leave it alone unless you're upgrading on purpose.
export const apiVersion = env.PUBLIC_SANITY_API_VERSION || '2026-12-01';
