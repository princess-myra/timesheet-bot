const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { loadEnv, getRequiredEnv } = require("../scripts/env");

loadEnv();

const storageStatePath = path.resolve(
    process.cwd(),
    process.env.PLAYWRIGHT_STORAGE_STATE || "storageState.json"
);

const emailSelectors = [
    'input[type="email"]',
    'input[name*="email" i]',
    'input[id*="email" i]',
];

const passwordSelectors = [
    'input[type="password"]',
    'input[name*="password" i]',
    'input[id*="password" i]',
];

async function fillFirstVisible(page, selectors, value, label) {
    for (const selector of selectors) {
        const locator = page.locator(selector).first();
        if (await locator.isVisible().catch(() => false)) {
            await locator.fill(value);
            return;
        }
    }
    throw new Error(`Could not find a visible ${label} input.`);
}

async function clickSubmit(page) {
    const buttonByType = page.locator(
        'button[type="submit"], input[type="submit"]'
    );
    if (await buttonByType.first().isVisible().catch(() => false)) {
        await buttonByType.first().click();
        return;
    }

    const buttonByRole = page.getByRole("button", {
        name: /log in|login|sign in|continue/i,
    });
    if (await buttonByRole.first().isVisible().catch(() => false)) {
        await buttonByRole.first().click();
        return;
    }

    throw new Error("Could not find a submit button.");
}

function shouldPauseBeforeSubmit() {
    const value = process.env.PAUSE_BEFORE_SUBMIT;
    if (!value) {
        return false;
    }
    return value.toLowerCase() === "true" || value === "1";
}

async function waitForEnter() {
    if (!process.stdin.isTTY) {
        return;
    }

    await new Promise((resolve) => {
        process.stdout.write(
            "Paused before submit. Press Enter to continue...\n"
        );
        process.stdin.resume();
        process.stdin.once("data", () => {
            process.stdin.pause();
            resolve();
        });
    });
}

async function ensureEmailPasswordLogin(page) {
    const loginAnotherWay = page.getByRole("button", {
        name: /login another way|use another method|other options/i,
    });
    const loginAnotherWayContainer = page.locator(
        ".normal-login-link-container"
    );

    if (await loginAnotherWay.first().isVisible().catch(() => false)) {
        await loginAnotherWay.first().click();
    } else if (
        await loginAnotherWayContainer.first().isVisible().catch(() => false)
    ) {
        await loginAnotherWayContainer.first().click();
    }

    const emailInput = page.locator('input#lemail[name="username"]');
    const passwordInput = page.locator('input[type="password"]');
    const loginButton = page.getByRole("button", { name: /^log in$/i });

    const waitMs = Number.parseInt(process.env.LOGIN_WAIT_MS || "60000", 10);
    await Promise.race([
        emailInput.waitFor({ state: "visible", timeout: waitMs }).catch(() => null),
        passwordInput.waitFor({ state: "visible", timeout: waitMs }).catch(() => null),
        loginButton.waitFor({ state: "visible", timeout: waitMs }).catch(() => null),
    ]);

    const hasLoginFields =
        (await emailInput.first().isVisible().catch(() => false)) ||
        (await passwordInput.first().isVisible().catch(() => false)) ||
        (await loginButton.first().isVisible().catch(() => false));

    if (!hasLoginFields) {
        throw new Error("Email/password login form did not appear.");
    }
}

async function getLoginContainer(page) {
    const container = page
        .locator("div", {
            has: page.locator('input[type="password"]'),
        })
        .filter({
            has: page.getByRole("button", { name: /^log in$/i }),
        })
        .first();

    if (await container.isVisible().catch(() => false)) {
        return container;
    }

    throw new Error("Could not locate the email/password login container.");
}

async function fillEmailInContainer(container, email) {
    const explicitEmail = container.locator('input#lemail[name="username"]');
    if (await explicitEmail.first().isVisible().catch(() => false)) {
        await explicitEmail.first().fill(email);
        return;
    }

    const labeledEmail = container.getByRole("textbox", {
        name: /email address|email/i,
    });
    if (await labeledEmail.first().isVisible().catch(() => false)) {
        await labeledEmail.first().fill(email);
        return;
    }

    await fillFirstVisible(
        container,
        [
            'input[type="email"]',
            'input[name="username"]',
            'input[id="lemail"]',
            'input[placeholder*="email" i]',
            'input[aria-label*="email" i]',
            'input[name*="email" i]',
            'input[id*="email" i]',
            'input[type="text"]',
        ],
        email,
        "email"
    );
}

async function dumpDebugArtifacts(page, testInfo, label) {
    const htmlPath = testInfo.outputPath(`page-${label}.html`);
    const screenshotPath = testInfo.outputPath(`page-${label}.png`);
    const html = await page.content();
    fs.writeFileSync(htmlPath, html);
    await page.screenshot({ path: screenshotPath, fullPage: true });
}

test("login to BambooHR home page", async ({ page }) => {
    const baseUrl = getRequiredEnv("BAMBOOHR_BASE_URL");
    const homeUrl = process.env.BAMBOOHR_HOME_URL || `${baseUrl}/home/`;
    const email = getRequiredEnv("BAMBOOHR_EMAIL");
    const password = getRequiredEnv("BAMBOOHR_PASSWORD");

    try {
        await page.goto(homeUrl, { waitUntil: "domcontentloaded" });
        await ensureEmailPasswordLogin(page);
        const loginContainer = await getLoginContainer(page);
        await fillEmailInContainer(loginContainer, email);
        await fillFirstVisible(loginContainer, passwordSelectors, password, "password");
        if (shouldPauseBeforeSubmit()) {
            await waitForEnter();
        }
        const loginButton = loginContainer.getByRole("button", {
            name: /^log in$/i,
        });
        if (await loginButton.first().isVisible().catch(() => false)) {
            await loginButton.first().click();
        } else {
            await clickSubmit(page);
        }
    } catch (error) {
        await dumpDebugArtifacts(page, test.info(), "failure");
        throw error;
    }

    await page.waitForLoadState("networkidle", { timeout: 30_000 });

    const verificationHint = page.locator(
        'text=/verification|authenticator|code|sms|phone|2-step|two-step/i'
    );
    const oneTimeCodeInput = page.locator(
        'input[name="oneTimeCode"], input[aria-label="one-time-code"]'
    );
    const emailFieldStillVisible = page.locator(emailSelectors.join(", "));
    const shouldPauseForVerification =
        (await verificationHint.first().isVisible().catch(() => false)) ||
        (await oneTimeCodeInput.first().isVisible().catch(() => false));

    if (shouldPauseForVerification) {
        await waitForEnter();
    }

    if (await emailFieldStillVisible.first().isVisible().catch(() => false)) {
        throw new Error("Login form still visible after submit.");
    }

    await page.context().storageState({ path: storageStatePath });
    await expect(page).not.toHaveURL(/reset/i);
});
