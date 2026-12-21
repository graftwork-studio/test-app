import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export const THEMES = [
  { name: "light", colorScheme: "light", contrast: "no-preference" },
  { name: "dark", colorScheme: "dark", contrast: "no-preference" },
  { name: "high-contrast", colorScheme: "light", contrast: "more" },
] as const;

export type Theme = (typeof THEMES)[number];

export const WIDTHS = [320, 768, 1280] as const;

/** Opens a page in a theme, the way a user's operating system would ask for it. */
export async function openInTheme(page: Page, path: string, theme: Theme) {
  await page.emulateMedia({ colorScheme: theme.colorScheme, contrast: theme.contrast, reducedMotion: "reduce" });
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
}

/**
 * Text colours the design system accepts below 4.5:1 in light and dark, to match
 * Notion (`EXCEPTIONS` in @graftwork/tokens). Body, secondary and label text are
 * never excused, and nothing is excused in high contrast. Don't add to this list:
 * the design system decides the exceptions.
 */
const ACCEPTED_TEXT = ["--gw-color-text-tertiary", "--gw-color-text-placeholder"];
const ACCEPTED_MINIMUM = 2.4;

/** The accepted colours in the theme the page is showing now, as hex. Empty in high contrast. */
async function acceptedTextColours(page: Page): Promise<string[]> {
  return page.evaluate((names) => {
    const root = document.documentElement;
    const chosen = root.getAttribute("data-theme");
    const highContrast = chosen ? chosen === "high-contrast" : window.matchMedia("(prefers-contrast: more)").matches;
    if (highContrast) return [];
    const styles = getComputedStyle(root);
    return names.map((name) => styles.getPropertyValue(name).trim().toLowerCase()).filter(Boolean);
  }, ACCEPTED_TEXT);
}

/** axe with WCAG 2.2 A/AA, apart from the design system's accepted text colours. */
export async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const accepted = await acceptedTextColours(page);
  const violations = results.violations
    .map((violation) => {
      if (violation.id !== "color-contrast") return violation;
      const nodes = violation.nodes.filter((node) => {
        const data = node.any[0]?.data as { fgColor?: string; contrastRatio?: number } | undefined;
        const excused = accepted.includes(data?.fgColor ?? "") && (data?.contrastRatio ?? 0) >= ACCEPTED_MINIMUM;
        return !excused;
      });
      return { ...violation, nodes };
    })
    .filter((violation) => violation.nodes.length > 0);
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

/** WCAG 1.4.10: the page never scrolls sideways. Polled, because charts resize a moment after the viewport. */
export async function expectNoSidewaysScroll(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), {
      message: "page scrolls sideways",
    })
    .toBeLessThanOrEqual(0);
}
