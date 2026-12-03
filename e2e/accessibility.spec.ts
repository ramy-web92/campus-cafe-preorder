// E2E-A01, E2E-A02 — docs/sprints/sprint-3/sts.md (F-14, NFR-08, AC-130, AC-131)
// A01: axe-core on the 7 main screens with seeded data; no violation of impact "serious" or "critical" is allowed.
// A02: a Customer orders and opens the order, then an Operator accepts it, using only the keyboard.
import { test, expect, Page, Locator } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import { PASSWORD, login, logout } from "./helpers";

// Bootstrap turns off its colour transitions under reduced motion, so axe reads the final colours
// instead of a frame in the middle of a 0.15 s transition after a click.
test.use({ reducedMotion: "reduce" });
const OUT = "artifacts/sprint-3/accessibility";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const summary: { screen: string; violations: { id: string; impact: string | null | undefined; nodes: number }[] }[] = [];

/** Runs axe on the current page, saves a screenshot and the result, and returns the serious/critical violations. */
async function audit(page: Page, screen: string) {
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  summary.push({ screen, violations: results.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })) });
  await page.screenshot({ path: `${OUT}/a01-${screen}.png`, fullPage: true });
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

test.afterAll(() => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(`${OUT}/axe-summary.json`, JSON.stringify(summary, null, 2));
});

test("E2E-A01 the 7 main screens have no serious or critical axe violations (AC-130)", async ({ page }) => {
  fs.mkdirSync(OUT, { recursive: true });
  const found: Record<string, string[]> = {};

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  found.login = await audit(page, "login");

  await login(page, "alice@cafe.test");
  await page.getByRole("button", { name: "Add Iced Latte" }).click(); // menu with a cart line
  found.menu = await audit(page, "menu-cart");

  await page.getByRole("button", { name: "My orders", exact: true }).click();
  await expect(page.getByRole("table")).toBeVisible(); // the seeded orders are listed
  found.myOrders = await audit(page, "my-orders");

  await page.getByRole("table").getByRole("button").first().click();
  await expect(page.getByRole("heading", { name: /^Order ORD-\d{8}-\d{4}$/ })).toBeVisible();
  found.orderDetail = await audit(page, "order-detail");
  await logout(page);

  await login(page, "olivia@cafe.test");
  await expect(page.getByRole("table")).toBeVisible();
  found.queue = await audit(page, "order-queue");

  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(page.getByRole("table", { name: "Coffee items" })).toBeVisible();
  found.menuManagement = await audit(page, "menu-management");

  await page.getByRole("button", { name: "Sales", exact: true }).click();
  await expect(page.getByTestId("completed-orders")).toBeVisible();
  found.sales = await audit(page, "sales");

  expect(found).toEqual({ login: [], menu: [], myOrders: [], orderDetail: [], queue: [], menuManagement: [], sales: [] });
});

/** Presses Tab until the target has the focus (no mouse). Fails if it is not reached. */
async function tabTo(page: Page, target: Locator, max = 120) {
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Could not reach ${target} with the Tab key`);
}

/** The focused element must show a visible focus indicator (outline or box-shadow). */
async function expectVisibleFocus(target: Locator) {
  const style = await target.evaluate((el) => {
    const s = getComputedStyle(el);
    return { outline: s.outlineStyle !== "none" && s.outlineWidth !== "0px", shadow: s.boxShadow !== "none" };
  });
  expect(style.outline || style.shadow).toBe(true);
}

async function keyboardLogin(page: Page, email: string) {
  await page.goto("/");
  await tabTo(page, page.getByLabel("Email"));
  await page.keyboard.type(email);
  await page.keyboard.press("Tab");
  await page.keyboard.type(PASSWORD);
  await page.keyboard.press("Enter");
}

test("E2E-A02 order placed, opened and accepted with the keyboard only (AC-131)", async ({ page }) => {
  // Customer
  await keyboardLogin(page, "alice@cafe.test");
  const addLatte = page.getByRole("button", { name: "Add Iced Latte" });
  await expect(addLatte).toBeVisible();
  await tabTo(page, addLatte);
  await expectVisibleFocus(addLatte);
  await page.keyboard.press("Enter");
  const addCroissant = page.getByRole("button", { name: "Add Croissant" });
  await tabTo(page, addCroissant);
  await page.keyboard.press("Space");
  const place = page.getByRole("button", { name: "Place order" });
  await tabTo(page, place);
  await expectVisibleFocus(place);
  await page.keyboard.press("Enter");
  const heading = page.getByRole("heading", { name: /^Order ORD-\d{8}-\d{4}$/ });
  await expect(heading).toBeVisible();
  const orderNumber = (await heading.textContent())!.replace("Order ", "");
  await page.screenshot({ path: `${OUT}/a02-customer-order.png`, fullPage: true });

  // open it again from My orders
  await tabTo(page, page.getByRole("button", { name: "My orders", exact: true }));
  await page.keyboard.press("Enter");
  const link = page.getByRole("button", { name: orderNumber, exact: true });
  await expect(link).toBeVisible();
  await tabTo(page, link);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: `Order ${orderNumber}` })).toBeVisible();
  await tabTo(page, page.getByRole("button", { name: "Log out" }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

  // Operator
  await keyboardLogin(page, "olivia@cafe.test");
  const accept = page.getByRole("button", { name: `Accept ${orderNumber}` });
  await expect(accept).toBeVisible();
  await tabTo(page, accept, 200);
  await expectVisibleFocus(accept);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: `Order ${orderNumber} accepted.` })).toBeVisible();
  await page.screenshot({ path: `${OUT}/a02-operator-accepted.png`, fullPage: true });
});
