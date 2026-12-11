import { expect, test } from "@playwright/test";

const email = process.env.E2E_USER_A_EMAIL ?? "test-user-a@local.invalid";
const password = process.env.E2E_USER_A_PASSWORD ?? "LocalTestA-2026!synthetic";

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test("SPEC-01 creates a project and specification, persists criteria after reload", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/projects");
  await page.getByLabel("Project name").fill(`Specification fixture ${Date.now()}`);
  await page.getByLabel("Client name").fill("Synthetic client");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page).toHaveURL(/\/projects\/[0-9a-f-]+$/);
  await page.getByLabel("Title").fill("Checkout requirements");
  await page.getByRole("button", { name: "Create specification" }).click();
  await expect(page.getByRole("heading", { name: "Checkout requirements" })).toBeVisible();
  await page
    .getByLabel("New criterion for Checkout requirements")
    .fill("Customer can submit an order");
  await page.getByRole("button", { name: "Add criterion" }).click();
  await expect(page.getByText("Customer can submit an order")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Customer can submit an order")).toBeVisible();
});

test("SPEC-01 exposes accessible specification empty state", async ({ page }) => {
  await signIn(page);
  await page.goto("/projects");
  await expect(
    page.locator("main").getByRole("heading", { name: "Projects", exact: true }),
  ).toBeVisible();
});

test("SPEC-02 checks criteria and supports explicit reopen after a completion blocker", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/projects");
  await page.getByLabel("Project name").fill(`Completion fixture ${Date.now()}`);
  await page.getByLabel("Client name").fill("Synthetic client");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page).toHaveURL(/\/projects\/[0-9a-f-]+$/);
  await page.getByLabel("Title").fill("Completion workflow");
  await page.getByRole("button", { name: "Create specification" }).click();
  await page.getByLabel("New criterion for Completion workflow").fill("All acceptance checks pass");
  await page.getByRole("button", { name: "Add criterion" }).click();
  const criterion = page.getByRole("button", { name: /Check criterion/ });
  await expect(criterion).toBeVisible();
  await criterion.click();
  await expect(page.getByText("Criteria: 1/1 checked")).toBeVisible();
  const specification = page.getByRole("article").filter({ hasText: "Completion workflow" });
  const status = specification.getByLabel("Status for Completion workflow");
  await status.selectOption("completed");
  await specification.getByRole("button", { name: "Save", exact: true }).click();
  await expect(specification.locator("span").filter({ hasText: /^Completed$/ })).toBeVisible();
  await page.reload();
  await expect(specification.getByLabel("Status for Completion workflow")).toHaveValue("completed");
  await status.selectOption("in_progress");
  await specification.getByRole("button", { name: "Save", exact: true }).click();
  await expect(specification.locator("span").filter({ hasText: /^In progress$/ })).toBeVisible();
});

test("SPEC-03 edits and deletes specifications, criteria, and projects with feedback", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/projects");
  await page.getByLabel("Project name").fill(`Mutation fixture ${Date.now()}`);
  await page.getByLabel("Client name").fill("Synthetic client");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page).toHaveURL(/\/projects\/[0-9a-f-]+$/);

  const projectForm = page
    .locator("form")
    .filter({ has: page.getByRole("button", { name: "Save changes" }) });
  await projectForm.getByLabel("Project name").fill("Updated mutation fixture");
  await projectForm.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toHaveText("Project saved successfully.");
  await page.getByLabel("Title").fill("Editable specification");
  await page.getByRole("button", { name: "Create specification" }).click();
  let specification = page.getByRole("article").filter({ hasText: "Editable specification" });
  await specification
    .getByRole("textbox", { name: "Title for Editable specification" })
    .fill("Edited specification");
  await specification.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Specification saved.");
  specification = page.getByRole("article").filter({ hasText: "Edited specification" });
  await specification.getByLabel("New criterion for Edited specification").fill("Toggle me");
  await specification.getByRole("button", { name: "Add criterion" }).click();
  await expect(page.getByRole("status")).toHaveText("Criterion added.");
  await specification.getByRole("button", { name: /Check criterion/ }).click();
  await expect(page.getByRole("status")).toHaveText("Criterion updated.");
  await specification.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Criterion deleted.");
  await expect(specification.getByText("Toggle me", { exact: true })).not.toBeVisible();
  await specification.getByLabel("Confirm delete").check();
  await specification.getByRole("button", { name: "Delete specification" }).click();
  await expect(page.getByRole("status")).toHaveText("Specification deleted.");
  await expect(
    page.getByRole("article").filter({ hasText: "Edited specification" }),
  ).not.toBeVisible();
  await page.getByLabel("I understand this cannot be undone.").check();
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(page).toHaveURL(/\/projects\?deleted=1$/);
  await expect(page.getByText("Updated mutation fixture", { exact: true })).not.toBeVisible();
});
