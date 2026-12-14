import { test as base, expect } from "@playwright/test";

const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await use(page);
    expect(errors).toEqual([]);
  },
});

test("Landing page, Generate dataset workflow, and Schema locked-until-loaded workflow", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText("Part of Linux Foundation Energy")).toBeVisible();

  // Launch Studio -> Option 1: Create a new simulation -> Generate a dataset
  await page.getByRole("button", { name: "Launch Studio" }).first().click();
  await expect(page.getByRole("heading", { name: "What would you like to do?" })).toBeVisible();

  await page.getByRole("button", { name: /Create a new simulation/ }).click();
  await expect(page.getByRole("heading", { name: "How would you like to start?" })).toBeVisible();

  // Generate workflow (6 steps, Name & Time is Step 1 of 6)
  await page.getByRole("button", { name: /Generate a dataset/ }).click();
  await expect(page.getByText("Step 1 of 6")).toBeVisible();
  await page.getByRole("button", { name: "Next: Scenarios →" }).click();
  await expect(page.getByText("Step 2 of 6")).toBeVisible();
  await page.getByRole("button", { name: "Next: Buildings →" }).click();
  await expect(page.getByText("Step 3 of 6")).toBeVisible();
  await expect(page.getByText("House demand profile")).toBeVisible();

  await page.getByRole("button", { name: "Next: Electric Vehicles →" }).click();
  await expect(page.getByText("Step 4 of 6")).toBeVisible();
  await page.getByRole("button", { name: "Next: Controller →" }).click();
  await expect(page.getByText("Step 5 of 6")).toBeVisible();
  await page.getByRole("button", { name: "Generate dataset package →" }).click();
  await expect(page.getByText("Step 6 of 6")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download community.yaml" })).toBeVisible();

  // Go back to Workflows -> Schema workflow (locked until loaded!)
  await page.getByRole("button", { name: "Workflows" }).click();
  await page.getByRole("button", { name: /Configure or import schema\.json/ }).click();
  await expect(page.getByText("Step 1 of 7")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next: Name & Time →" })).toBeDisabled();

  await page.getByRole("button", { name: "Load sample 3-phase schema.json" }).click();
  await expect(page.getByRole("button", { name: "Next: Name & Time →" })).toBeEnabled();
  await page.getByRole("button", { name: "Next: Name & Time →" }).click();
  await expect(page.getByText("Step 2 of 7")).toBeVisible();
});

test("Visualize results loads bundled sample simulations into Timeseries, KPIs and Compare", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Launch Studio" }).first().click();
  await page.getByRole("button", { name: /Visualize results/ }).click();
  await expect(
    page.getByRole("heading", { name: "Import CityLearn simulation folders", exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Load sample results" }).click();
  await expect(page.locator(".simulation-row")).toHaveCount(2, { timeout: 15000 });
  await expect(page.locator(".equipment-card.sim-chart").first()).toBeVisible();

  await page.getByRole("tab", { name: "KPIs", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Decision scorecard" })).toBeVisible();

  await page.getByRole("button", { name: "Compare simulations", exact: true }).click();
  await expect(page.locator(".compare-score-row").first()).toBeVisible();
});
