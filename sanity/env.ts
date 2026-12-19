// Which Sanity project and dataset the site and Studio use.
// These are not secret (they're visible in the browser anyway). They're read from
// environment variables so they can change without code edits, with the real
// values as a fallback so the site still works if the variables aren't set.

export const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID || 'mkalbu2u';
export const dataset = import.meta.env.PUBLIC_SANITY_DATASET || 'production';

// The date of the Sanity API version this code was written against.
// Leave it alone unless you're upgrading on purpose.
export const apiVersion = import.meta.env.PUBLIC_SANITY_API_VERSION || '2026-12-01';
