// Secret settings, read on the server only (never sent to the browser).
// Set them in Vercel → Project → Settings → Environment Variables,
// and in your local .env file for testing on your computer.
function read(name: string): string | undefined {
  const value = process.env[name] ?? ((import.meta.env ?? {}) as Record<string, string | undefined>)[name];
  return value?.trim() || undefined;
}

export function requireEnv(name: 'STRIPE_SECRET_KEY' | 'STRIPE_WEBHOOK_SECRET' | 'SANITY_API_WRITE_TOKEN'): string {
  const value = read(name);
  if (!value) throw new Error(`Missing ${name}. Add it in Vercel → Settings → Environment Variables, then redeploy.`);
  return value;
}
