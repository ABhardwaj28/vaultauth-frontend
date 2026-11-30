/** Temporary docs destination — a self-contained 403 page that follows the OS theme. */
export const DOCS_LINK = "/403.html";

/**
 * Auth CTAs open the in-site product demo rather than the live portal.
 * The hash keeps each entry point deep-linkable without a router dependency.
 */
export const demoHref = (path: string) =>
  /register|signup/i.test(path) ? "#demo-register" : "#demo-login";
