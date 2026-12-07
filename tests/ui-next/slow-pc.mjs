// The shared PC runs the UI suites under load (loadavg ~13), where a page can
// take well over 8 s to load. Every context any web-next UI test opens gets
// 30 s for navigation and actions: import this module first in each test file.
import { chromium } from "playwright";

export const SLOW_MS = 30000;

if (!chromium.__slowPc) {
  const launch = chromium.launch.bind(chromium);
  chromium.launch = async (...args) => {
    const browser = await launch(...args);
    const newContext = browser.newContext.bind(browser);
    browser.newContext = async (...a) => {
      const ctx = await newContext(...a);
      ctx.setDefaultNavigationTimeout(SLOW_MS);
      ctx.setDefaultTimeout(SLOW_MS);
      return ctx;
    };
    const newPage = browser.newPage.bind(browser);
    browser.newPage = async (...a) => {
      const page = await newPage(...a);
      page.setDefaultNavigationTimeout(SLOW_MS);
      page.setDefaultTimeout(SLOW_MS);
      return page;
    };
    return browser;
  };
  chromium.__slowPc = true;
}
