import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const userEmail = process.env.E2E_USER_A_EMAIL ?? "test-user-a@local.invalid";
const userPassword = process.env.E2E_USER_A_PASSWORD ?? "LocalTestA-2026!synthetic";
const logoutUserEmail = process.env.E2E_USER_B_EMAIL ?? "test-user-b@local.invalid";
const logoutUserPassword = process.env.E2E_USER_B_PASSWORD ?? "LocalTestB-2026!synthetic";

async function signIn(page: Page, email = userEmail, password = userPassword) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe.configure({ mode: "parallel" });

test("AUTH-01 valid login reaches protected workspace", async ({ page }) => {
  await signIn(page);
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { name: "Workspace" })).toBeVisible();
});

test("AUTH-01 invalid credentials show an error", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(userEmail);
  await page.getByLabel("Password").fill("invalid-local-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Email or password is incorrect.", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("AUTH-01 protects the dashboard and persists after reload", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/login(?:\?next=%2Fdashboard)?$/);

  await signIn(page);

  // Wait until authentication and navigation have completed.
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Workspace" })).toBeVisible();

  await page.reload();

  // Verify that the authenticated session survives reload.
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Workspace" })).toBeVisible();
});

test("AUTH-01 logout removes access after navigation", async ({ page }) => {
  await signIn(page, logoutUserEmail, logoutUserPassword);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login(?:\?next=%2Fdashboard)?$/);
});
