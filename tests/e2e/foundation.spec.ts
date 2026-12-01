import { expect, test } from "@playwright/test";
test("foundation home page presents the workspace shell", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("SpecFlow AI");
  await expect(
    page.getByRole("heading", { name: "From agreed requirements to confident delivery." }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in coming soon" })).toBeDisabled();
});
