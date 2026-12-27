import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectNoAxeViolations, expectNoSidewaysScroll, openInTheme, THEMES } from "./helpers";

// The project screen uses menus, breadcrumbs, toasts, dialogs and a data table
// the way a real app does. Design-system updates refresh the visual snapshots by
// themselves, so these journeys are what stops a broken release. Check what
// people can do here, not how it looks.

const PROJECT = "/projects/atlas";
const TASK = "Agree refund rules with finance";

const row = (page: Page, task: string) => page.getByRole("row").filter({ hasText: task });
const taskMenu = (page: Page, task: string) => page.getByRole("button", { name: `Actions for ${task}` });
const toastTitled = (page: Page, title: string) => page.getByRole("alertdialog").filter({ hasText: title });

/**
 * Waits until the page responds to keys. React Aria rebuilds the breadcrumb and the table
 * just after the page loads, so a key pressed before that goes to an element that's about to be replaced.
 */
async function waitUntilInteractive(page: Page) {
  await page.waitForFunction(() => {
    const state = window as typeof window & { lastCrumb?: Element | null; steadyFrames?: number };
    const crumb = document.querySelector('[data-slot="breadcrumb"] a');
    const isHydrated = crumb !== null && Object.keys(crumb).some((key) => key.startsWith("__reactProps"));
    state.steadyFrames = isHydrated && crumb === state.lastCrumb ? (state.steadyFrames ?? 0) + 1 : 0;
    state.lastCrumb = crumb;
    return state.steadyFrames >= 5;
  });
}

async function openProject(page: Page) {
  await page.goto(PROJECT);
  await waitUntilInteractive(page);
}

/** Menus fade in, and axe would measure the half-faded text. */
async function expectNoAxeViolationsOnceStill(page: Page) {
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
  await expectNoAxeViolations(page);
}

/** Moves a real pointer onto an element. React Aria ignores the first movement on a page, so make one elsewhere first. */
async function pointAt(page: Page, target: Locator) {
  await page.mouse.move(640, 600);
  await page.mouse.move(640, 610);
  await target.hover();
}

async function deleteTask(page: Page, task: string) {
  await taskMenu(page, task).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(row(page, task)).toHaveCount(0);
}

for (const theme of THEMES) {
  test(`project page has no axe violations in ${theme.name}, with each layer open`, async ({ page }) => {
    await openInTheme(page, PROJECT, theme);
    await waitUntilInteractive(page);
    await expectNoAxeViolationsOnceStill(page);

    await page.getByRole("link", { name: "Projects", exact: true }).press("ArrowDown");
    await expect(page.getByRole("menu", { name: "Other projects" })).toBeVisible();
    await expectNoAxeViolationsOnceStill(page);
    await page.keyboard.press("Escape");

    await taskMenu(page, TASK).click();
    await page.getByRole("menuitem", { name: "Status" }).click();
    await expect(page.getByRole("menu", { name: "Status" })).toBeVisible();
    await expectNoAxeViolationsOnceStill(page);
    await page.getByRole("menuitemradio", { name: "Done" }).press("Enter");
    await expect(toastTitled(page, "Moved to Done")).toBeVisible();
    await expectNoAxeViolationsOnceStill(page);

    await page.getByRole("button", { name: "New task" }).click();
    await page.getByRole("button", { name: "Add task" }).click();
    await expect(page.getByText("Enter a task name.")).toBeVisible();
    await expectNoAxeViolationsOnceStill(page);
  });
}

test("breadcrumbs: pointing at one opens its menu, and moving away closes it", async ({ page }) => {
  await openProject(page);
  const menus = page.getByRole("menu");
  await pointAt(page, page.getByRole("link", { name: "Projects", exact: true }));
  await expect(page.getByRole("menu", { name: "Other projects" })).toBeVisible();

  // Straight from one breadcrumb to the next: only the second menu stays.
  await page.getByRole("button", { name: "Graftwork" }).hover();
  await expect(page.getByRole("menu", { name: "Places in Graftwork" })).toBeVisible();
  await expect(menus).toHaveCount(1);

  // Leave at the speed of a hand. An instant flick can leave the menu open on a busy machine.
  for (let y = 40; y <= 600; y += 20) {
    await page.mouse.move(400 + y / 3, y);
    await page.waitForTimeout(16);
  }
  await expect(menus).toHaveCount(0);
});

test("breadcrumbs: the keyboard opens a menu, leaves it and follows a link", async ({ page }) => {
  await openProject(page);
  const crumb = page.getByRole("link", { name: "Projects", exact: true });
  await crumb.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Beacon" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(crumb).toBeFocused();

  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Beacon" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/projects\/beacon$/);
  await expect(page.getByRole("heading", { level: 1, name: "Beacon" })).toBeVisible();
  const trail = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(trail.locator('[aria-current="page"]')).toHaveText("Beacon");

  // A breadcrumb with a menu is still a link.
  await trail.getByRole("link", { name: "Projects" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
});

test("row menu: change a status with the keyboard, then undo it from the toast", async ({ page }) => {
  await openProject(page);
  const trigger = taskMenu(page, TASK);
  // The table is one Tab stop. Arrow keys move to a row, then to its last cell.
  await page.getByRole("button", { name: "Columns" }).focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  await expect(row(page, TASK)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Edit" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("menuitemradio", { name: "Blocked" })).toBeChecked();
  await page.getByRole("menuitemradio", { name: "Done" }).press("Enter");

  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(row(page, TASK)).toContainText("Done");
  await expect(page.getByText("4 of 10 tasks done")).toBeVisible();

  // F6 reaches the toast from anywhere, then Tab reaches its button.
  await expect(toastTitled(page, "Moved to Done")).toBeVisible();
  await page.keyboard.press("F6");
  await expect(page.getByRole("region", { name: /Notifications/ })).toBeFocused();
  const undo = page.getByRole("button", { name: "Undo" });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(undo).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(row(page, TASK)).toContainText("Blocked");
});

test("row menu: a deleted task comes back in the same place", async ({ page }) => {
  await openProject(page);
  await deleteTask(page, TASK);
  await page.getByRole("button", { name: "Undo" }).click();
  // The heading row is first, then this was the second task.
  await expect(page.getByRole("row").nth(2)).toContainText(TASK);
});

test("menus stay on screen at 320px wide", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openProject(page);
  await taskMenu(page, TASK).click();
  await page.getByRole("menuitem", { name: "Status" }).click();
  await expect(page.getByRole("menuitemradio", { name: "Done" })).toBeVisible();
  for (const menu of await page.getByRole("menu").all()) {
    await expect(menu).toBeInViewport({ ratio: 1 });
  }
  await page.getByRole("menuitemradio", { name: "Done" }).click();
  await expect(toastTitled(page, "Moved to Done")).toBeInViewport({ ratio: 1 });
  await expectNoSidewaysScroll(page);
});

test("toasts go after 8 seconds, and wait while the pointer is on them", async ({ page }) => {
  await page.clock.install();
  await openProject(page);
  await deleteTask(page, TASK);
  const toast = toastTitled(page, "Task deleted");
  await expect(toast).toBeVisible();
  await page.clock.runFor(6000);
  await expect(toast).toBeVisible();

  await pointAt(page, toast);
  await page.clock.runFor(20_000);
  await expect(toast).toBeVisible();

  await page.mouse.move(640, 300, { steps: 5 });
  await page.clock.runFor(8000);
  await expect(toast).toHaveCount(0);
  await expect(row(page, TASK)).toHaveCount(0);
});

test("several toasts show together, and each can be dismissed", async ({ page }) => {
  await openProject(page);
  await deleteTask(page, TASK);
  await taskMenu(page, "Add Apple Pay and Google Pay").click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(2);
  await toastTitled(page, "Task duplicated").getByRole("button", { name: "Dismiss" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(1);
  await expect(toastTitled(page, "Task deleted")).toBeVisible();
});

test("new task: errors are linked to their field, and saving shows a toast", async ({ page }) => {
  await openProject(page);
  const open = page.getByRole("button", { name: "New task" });
  await open.click();
  const sheet = page.getByRole("dialog", { name: "New task" });
  await sheet.getByRole("button", { name: "Add task" }).click();
  const name = sheet.getByRole("textbox", { name: /Task name/ });
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(name).toHaveAccessibleDescription(/Enter a task name\./);

  await name.fill("Check the refund emails");
  // Day first, because the app is in British English.
  await expect(sheet.getByRole("spinbutton").first()).toHaveAccessibleName(/^day/i);
  await sheet.getByRole("button", { name: "Add task" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(open).toBeFocused();
  await expect(toastTitled(page, "Task added without an owner")).toBeVisible();
  await expect(page.getByRole("row").nth(1)).toContainText("Check the refund emails");
});

test("edit task: the sheet opened from a row menu gives focus back to that row", async ({ page }) => {
  await openProject(page);
  await taskMenu(page, TASK).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  const sheet = page.getByRole("dialog", { name: "Edit task" });
  await expect(sheet.getByRole("textbox", { name: /Task name/ })).toHaveValue(TASK);
  await sheet.getByRole("button", { name: /Owner/ }).click();
  await page.getByRole("option", { name: "Lena Fischer" }).click();
  await sheet.getByRole("button", { name: "Save changes" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(taskMenu(page, TASK)).toBeFocused();
  await expect(row(page, TASK)).toContainText("Lena Fischer");
  await expect(toastTitled(page, "Changes saved")).toBeVisible();
});

test("archiving asks first, makes the project read-only and can be undone", async ({ page }) => {
  await openProject(page);
  const actions = page.getByRole("button", { name: "Project actions" });
  const archive = page.getByRole("menuitem", { name: "Archive project" });
  const question = page.getByRole("alertdialog", { name: "Archive Atlas?" });

  await actions.click();
  await archive.click();
  await question.getByRole("button", { name: "Cancel" }).click();
  await expect(question).toHaveCount(0);
  await expect(actions).toBeFocused();

  await actions.click();
  await archive.click();
  await question.getByRole("button", { name: "Archive project" }).click();
  await expect(question).toHaveCount(0);
  await expect(page.getByRole("button", { name: "New task" })).toHaveCount(0);
  await expect(taskMenu(page, TASK)).toHaveCount(0);

  await toastTitled(page, "Atlas archived").getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: "New task" })).toBeVisible();
  await expect(taskMenu(page, TASK)).toBeVisible();
});

for (const works of [true, false]) {
  test(`copying the link shows a toast when it ${works ? "works" : "fails"}`, async ({ page }) => {
    await page.addInitScript((resolves) => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: () => (resolves ? Promise.resolve() : Promise.reject(new Error("Not allowed"))) },
      });
    }, works);
    await openProject(page);
    await page.getByRole("button", { name: "Project actions" }).click();
    await page.getByRole("menuitem", { name: "Copy link" }).click();
    await expect(toastTitled(page, works ? "Link copied" : "Couldn't copy the link")).toBeVisible();
  });
}

test("task table: columns stay put when sorting and changing page", async ({ page }) => {
  await openProject(page);
  const headings = page.getByRole("columnheader");
  const starts = () => headings.evaluateAll((all) => all.map((heading) => Math.round(heading.getBoundingClientRect().left)));
  await expect(headings.first()).toHaveAttribute("data-column-width");
  const before = await starts();

  const task = page.getByRole("columnheader", { name: /^Task/ });
  for (const direction of ["ascending", "descending"]) {
    await task.click();
    await expect(task).toHaveAttribute("aria-sort", direction);
    expect(await starts()).toEqual(before);
  }
  await page.getByRole("navigation", { name: "Tasks pages" }).getByText("Next").click();
  await expect(page.getByRole("row")).toHaveCount(3);
  expect(await starts()).toEqual(before);
});

test("task table: search, sort, change page and hide a column", async ({ page }) => {
  await openProject(page);
  const search = page.getByRole("textbox", { name: "Find a task" });
  await search.fill("refund");
  await expect(page.getByText("1 row", { exact: true })).toBeVisible();
  await search.fill("nothing like this");
  await expect(page.getByText("No tasks match your search.")).toBeVisible();
  await search.fill("");

  await page.getByRole("columnheader", { name: "Task" }).click();
  await expect(page.getByRole("columnheader", { name: "Task" })).toHaveAttribute("aria-sort", "ascending");
  await expect(page.getByRole("row").nth(1)).toContainText("Add Apple Pay");

  await page.getByRole("navigation", { name: "Tasks pages" }).getByText("Next").click();
  await expect(page.getByRole("row")).toHaveCount(3);

  await page.getByRole("button", { name: "Columns" }).click();
  await page.getByRole("menuitemcheckbox", { name: "Priority" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("columnheader", { name: "Priority" })).toHaveCount(0);
});

test("the sidebar opens as a sheet on a phone and goes to another project", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openProject(page);
  await page.getByRole("button", { name: "Toggle sidebar" }).click();
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Atlas" })).toHaveAttribute("aria-current", "page");
  await nav.getByRole("link", { name: "Cobalt" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Cobalt" })).toBeVisible();
  await expect(page.getByText("No tasks yet")).toBeVisible();
});

test("one skip link goes past the sidebar to the project", async ({ page }) => {
  await openProject(page);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toHaveCount(1);
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
  // The next Tab stop is in the content, not the sidebar.
  await page.keyboard.press("Tab");
  await expect(page.locator("#main :focus")).toHaveCount(1);
});
