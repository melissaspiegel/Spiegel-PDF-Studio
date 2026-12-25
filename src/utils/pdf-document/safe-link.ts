/**
 * Allows only external web and email links, excluding executable
 * URL schemes. Returns undefined for unsupported destinations.
 */
export function safeLink(value: string): string | undefined {
  try {
    const url = new URL(value);
    if (['http:', 'https:', 'mailto:'].includes(url.protocol)) {
      return url.href;
    }
  } catch {
    // A malformed or unsupported link is not activated.
  }
  return undefined;
}

/** Finds the target associated with a visible, whitespace-free text token. */
export function tokenLink(token: string): string | undefined {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(token) && !token.includes('://')) {
    return safeLink('mailto:' + token);
  }
  return safeLink(token);
}
