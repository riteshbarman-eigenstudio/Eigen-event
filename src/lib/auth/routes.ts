const protectedRoots = ["/dashboard", "/events", "/contacts", "/integrations", "/settings", "/team", "/tutorial", "/onboarding"];

/** True for pages that need a signed-in user. */
export function isProtectedPath(pathname: string) {
  return protectedRoots.some((root) => pathname === root || pathname.startsWith(`${root}/`));
}
