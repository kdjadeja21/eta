const SKY_ROUTES = ["/daily-view", "/dashboard"];

/** Routes that use the sky landscape theme. */
export function isSkyRoute(pathname: string) {
  return SKY_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}
