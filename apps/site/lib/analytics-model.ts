// The parts of anonymous analytics that need no browser, so they can be tested in Node.

// A browser driven by a script (Playwright, Selenium, a headless crawler) says so in
// `navigator.webdriver`. Its page views are checks, not readers, so nothing is sent for them.
export function isAutomated(nav: { webdriver?: boolean } | undefined): boolean {
  return Boolean(nav?.webdriver);
}

// The page an event belongs to. Usually the one in the address bar, but a page leave is reported
// after a client-side navigation has already changed the address, so it names its page itself.
export function eventPage(
  location: { origin: string; pathname: string },
  page?: string,
): { $current_url: string; $pathname: string } {
  const pathname = page ?? location.pathname;
  return { $current_url: location.origin + pathname, $pathname: pathname };
}
