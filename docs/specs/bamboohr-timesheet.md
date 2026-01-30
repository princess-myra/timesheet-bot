# BambooHR Timesheet Automation Spec

## Goals
- Provide a Playwright login flow for BambooHR using email/password.
- Persist an authenticated session for reuse by later automation.
- Prepare for daily timesheet entry once field details are known.

## Non-Goals
- Filling timesheet data (pending field mapping and rules).
- Managing device verification or MFA automation.

## Configuration
- Credentials and runtime settings are provided via `.env` in the repo root.
- Sample values live in `env.example`.

Required variables:
- `BAMBOOHR_BASE_URL` (example: `https://algolia.bamboohr.com`)
- `BAMBOOHR_HOME_URL` (example: `https://algolia.bamboohr.com/home/`)
- `BAMBOOHR_EMAIL`
- `BAMBOOHR_PASSWORD`
- `PLAYWRIGHT_STORAGE_STATE` (default: `storageState.json`)
- `HEADLESS` (default: `false` for manual verification)

## Login Flow (Phase 1)
1. Navigate to `BAMBOOHR_HOME_URL`.
2. Fill email and password fields.
3. Submit the login form.
4. If device verification is required, complete it manually.
5. Save storage state for reuse in later runs.

Success criteria:
- Authenticated session is saved to `PLAYWRIGHT_STORAGE_STATE`.
- Subsequent runs can open the home page without reauth.

## Timesheet Flow (Phase 2 - To Be Defined)
TBD based on:
- Timesheet page URL.
- Required fields (project, task, hours, notes).
- Time entry rules (weekdays, holidays, PTO).
- Validation and warning handling.

## Daily Automation (NAS)
- Run the Playwright job once per day via cron on the NAS.
- Use the stored state to avoid repeated device verification.

Example cron entry (local timezone):
- `0 18 * * 1-5 cd /path/to/timesheet-bot && npx playwright test tests/bamboohr-login.spec.js`

## Risks and Mitigations
- UI changes: selectors are resilient, but may need tuning.
- Device verification: requires a trusted device session.
- Session expiry: rerun login flow to refresh state.
