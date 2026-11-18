const AUTH_PATH = /^\/(?:login|register|sso-callback)(?:\/|$)/;

export function getAuthRedirect(
  value?: string | null,
  origin = "http://localhost",
) {
  if (!value || /[\s\\]/.test(value)) return "/shop";

  try {
    const url = new URL(value, origin);
    if (url.origin !== origin || AUTH_PATH.test(url.pathname)) return "/shop";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/shop";
  }
}
