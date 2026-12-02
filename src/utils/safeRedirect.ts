/**
 * Where to go after logging in, from ?redirect=. Only paths inside this app are accepted
 * ("/cart", not "https://evil.example", "//evil.example" or "/\evil.example"), so the link cannot
 * send users to another site.
 */
export function safeRedirect(value: string | null | undefined, fallback = '/'): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback;
  return value;
}
