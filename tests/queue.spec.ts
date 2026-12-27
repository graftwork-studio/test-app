import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations, expectNoSidewaysScroll, openInTheme, THEMES } from "./helpers";

// The work queue uses everything the design system offers for wide tables.
// Design-system updates refresh the visual snapshots by themselves, so these
// journeys are what stops a broken release.

const table = (page: Page) => page.getByRole("grid", { name: "Reviews" });
const heading = (page: Page, name: string) => page.getByRole("columnheader", { name: new RegExp(`^${name}`) });
/** The part of the table that scrolls sideways. */
const scroller = (page: Page) => table(page).locator("..");
const left = async (page: Page, name: string) => (await heading(page, name).boundingBox())?.x ?? NaN;

/** Waits until the table responds. The pinned columns are measured once the page is interactive. */
async function openQueue(page: Page) {
  await page.goto("/queue");
  await expect(table(page).getByRole("row").nth(5)).toBeVisible();
  await page.waitForFunction(() => {
    const root = document.querySelector<HTMLElement>('[data-slot="data-table"]');
    return root?.style.getPropertyValue("--table-pinned-width") !== "";
  });
}

/** Tabs into the table, which puts focus on its first row. From there, arrow keys move around. */
async function enterTable(page: Page) {
  await page.getByRole("button", { name: "Columns" }).focus();
  await page.keyboard.press("Tab");
  await expect(table(page).getByRole("row", { name: /^Overdue/ })).toBeFocused();
}

for (const theme of THEMES) {
  test(`work queue and review page have no axe violations in ${theme.name}`, async ({ page }) => {
    await openInTheme(page, "/queue", theme);
    await expectNoAxeViolations(page);

    await page.getByRole("button", { name: "Risk", exact: true }).click();
    await expect(page.getByRole("menuitemcheckbox", { name: "High" })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
    await expectNoAxeViolations(page);
    await page.keyboard.press("Escape");

    await openInTheme(page, "/queue/REV-48213", theme);
    await expectNoAxeViolations(page);
  });
}

test("the customer stays in view while the other columns scroll", async ({ page }) => {
  await openQueue(page);
  const [customer, status] = [await left(page, "Customer"), await left(page, "Status")];
  await scroller(page).evaluate((element) => (element.scrollLeft = 300));
  await expect.poll(async () => Math.round(status - (await left(page, "Status")))).toBe(300);
  expect(Math.abs((await left(page, "Customer")) - customer)).toBeLessThan(1);
});

test("on a phone every column scrolls, and the page doesn't", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openQueue(page);
  const customer = await left(page, "Customer");
  await scroller(page).evaluate((element) => (element.scrollLeft = 150));
  await expect.poll(async () => Math.round(customer - (await left(page, "Customer")))).toBe(150);
  await expectNoSidewaysScroll(page);
});

test("filters narrow the queue, combine, and clear", async ({ page }) => {
  await openQueue(page);
  await page.getByRole("button", { name: "Risk", exact: true }).click();
  await page.getByRole("menuitemcheckbox", { name: "High" }).click();
  await page.keyboard.press("Escape");
  const count = page.getByText(/^\d+ rows, 0 of 500 selected$/);
  await expect(count).toBeVisible();
  const highRisk = Number.parseInt((await count.textContent()) ?? "", 10);

  await page.getByRole("button", { name: "Owner", exact: true }).click();
  await page.getByRole("menuitemcheckbox", { name: "Nobody yet" }).click();
  await page.keyboard.press("Escape");
  await expect.poll(async () => Number.parseInt((await count.textContent()) ?? "", 10)).toBeLessThan(highRisk);
  await expect(table(page).getByText("Medium", { exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByText("0 of 500 selected", { exact: true })).toBeVisible();
});

test("the keyboard closes and opens a group", async ({ page }) => {
  await openQueue(page);
  const overdue = page.getByRole("button", { name: "Overdue 60 rows" });
  await enterTable(page);
  await page.keyboard.press("ArrowRight");
  await expect(overdue).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(overdue).toHaveAttribute("aria-expanded", "false");
  // The first page fills up from the next group.
  await expect(table(page).getByRole("link")).toHaveCount(25);
  await page.keyboard.press("Enter");
  await expect(overdue).toHaveAttribute("aria-expanded", "true");
});

test("columns can be resized by dragging and with the keyboard", async ({ page }) => {
  await openQueue(page);
  const width = async () => (await heading(page, "Status").boundingBox())?.width ?? 0;
  const start = await width();
  const edge = heading(page, "Status").getByRole("slider");
  await enterTable(page);
  await edge.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect.poll(width).toBeGreaterThan(start);

  const wider = await width();
  const box = await heading(page, "Status").boundingBox();
  if (!box) throw new Error("The Status heading isn't visible");
  await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width + 60, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect.poll(width).toBeGreaterThan(wider + 40);
});

test("a hidden column can be shown from the Columns menu", async ({ page }) => {
  await openQueue(page);
  await expect(heading(page, "Reference")).toHaveCount(0);
  await page.getByRole("button", { name: "Columns" }).click();
  await page.getByRole("menuitemcheckbox", { name: "Reference" }).click();
  await page.keyboard.press("Escape");
  await expect(heading(page, "Reference")).toHaveCount(1);
  await expect(page.getByText("REV-48210", { exact: true })).toHaveCount(1);
});

test("selected reviews can be assigned, and a review opens", async ({ page }) => {
  await openQueue(page);
  const assign = page.getByRole("button", { name: "Assign to me" });
  await expect(assign).toBeDisabled();
  const row = table(page).getByRole("row").filter({ hasText: "Nobody yet" }).first();
  const customer = (await row.getByRole("link").textContent()) ?? "";
  const href = await row.getByRole("link").getAttribute("href");
  // The input is hidden behind its drawn box, which is what people click.
  await row.locator("label").click();
  await expect(page.getByText("1 of 500 selected", { exact: true })).toBeVisible();
  await assign.click();
  await expect(page.getByRole("alertdialog").filter({ hasText: "1 review assigned to you" })).toBeVisible();
  const link = page.locator(`a[href="${href}"]`);
  await expect(table(page).getByRole("row").filter({ has: link })).toContainText("Priya Shah");

  await link.click();
  await expect(page.getByRole("heading", { level: 1, name: customer })).toBeVisible();
});

test("the comparisons on a review line up with each other", async ({ page }) => {
  await page.goto("/queue/REV-48213");
  const now = page.getByRole("columnheader", { name: "Now" });
  await expect(now).toHaveCount(3);
  const starts = await now.evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().left)));
  expect(new Set(starts).size).toBe(1);
});
