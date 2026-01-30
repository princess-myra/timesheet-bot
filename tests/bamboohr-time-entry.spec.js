const { test, expect } = require("@playwright/test");
const { loadEnv, getRequiredEnv } = require("../scripts/env");

loadEnv();

async function setMeridiem(page, inputLocator, meridiem) {
  const fieldDiv = inputLocator.locator(
    'xpath=ancestor::div[contains(@class,"fieldDiv")]'
  );
  const hiddenSelect = fieldDiv.locator("select");

  if (await hiddenSelect.count()) {
    await hiddenSelect.evaluate((el, value) => {
      el.value = value;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }, meridiem);
    return;
  }

  const toggle = fieldDiv.locator(".fab-SelectToggle__container");
  if (await toggle.first().isVisible().catch(() => false)) {
    await toggle.first().click();
    await page.getByText(meridiem, { exact: true }).click();
  }
}

async function fillEntry(page, modal, entryIndex, start, end) {
  const inputs = modal.locator(".ClockField__formInput");
  const startIndex = entryIndex * 2;
  const endIndex = startIndex + 1;

  await expect(inputs).toHaveCount((entryIndex + 1) * 2, { timeout: 60_000 });

  const startInput = inputs.nth(startIndex);
  const endInput = inputs.nth(endIndex);

  await startInput.fill(start.time);
  await setMeridiem(page, startInput, start.meridiem);

  await endInput.fill(end.time);
  await setMeridiem(page, endInput, end.meridiem);
}

test("enter time worked entries", async ({ page }) => {
  const baseUrl = getRequiredEnv("BAMBOOHR_BASE_URL");
  const homeUrl = process.env.BAMBOOHR_HOME_URL || `${baseUrl}/home/`;

  await page.goto(homeUrl, { waitUntil: "domcontentloaded" });

  const addTimeEntryButton = page.locator(
    'button[data-bi-id="home-add-time-entry"]'
  );
  await expect(addTimeEntryButton).toBeVisible({ timeout: 60_000 });
  await addTimeEntryButton.click();

  const modal = page.locator(".ReactModal__Content--after-open");
  await expect(modal).toBeVisible({ timeout: 60_000 });
  await expect(
    modal.getByRole("heading", { name: /enter time worked/i })
  ).toBeVisible();

  await fillEntry(
    page,
    modal,
    0,
    { time: "9:00", meridiem: "AM" },
    { time: "12:00", meridiem: "PM" }
  );

  const addEntryButton = modal.getByRole("button", { name: "Add Entry" });
  await addEntryButton.click();

  await fillEntry(
    page,
    modal,
    1,
    { time: "1:00", meridiem: "PM" },
    { time: "6:00", meridiem: "PM" }
  );

  const saveButton = modal.getByRole("button", { name: "Save" });
  await expect(saveButton).toBeEnabled({ timeout: 30_000 });
  await saveButton.click();
});
