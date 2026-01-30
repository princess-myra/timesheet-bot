# Timesheet Bot

Playwright-based automation for BambooHR timesheet entry. Handles authentication with session persistence and automates daily time entry.

## Requirements

- Node.js >= 18
- Playwright browsers installed

## Setup

1. Install dependencies:

```bash
npm install
npx playwright install chromium
```

2. Create a `.env` file from the example:

```bash
cp env.example .env
```

3. Fill in your credentials in `.env`.

## Configuration

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `BAMBOOHR_BASE_URL` | Yes | - | Base URL (e.g., `https://algolia.bamboohr.com`) |
| `BAMBOOHR_HOME_URL` | No | `{BASE_URL}/home/` | Home page URL |
| `BAMBOOHR_EMAIL` | Yes | - | Your BambooHR email |
| `BAMBOOHR_PASSWORD` | Yes | - | Your BambooHR password |
| `PLAYWRIGHT_STORAGE_STATE` | No | `storageState.json` | Path to session storage file |
| `HEADLESS` | No | `false` | Run browser in headless mode |
| `PAUSE_BEFORE_SUBMIT` | No | `false` | Pause for manual intervention before login submit |
| `LOGIN_WAIT_MS` | No | `60000` | Timeout for login form detection (ms) |

## Usage

### Full Timesheet Entry

Runs login (if needed) then enters timesheet:

```bash
npm run timesheet
```

### Login Only

Authenticates and saves session state:

```bash
npm run test:login
```

### Timesheet Entry Only

Requires existing session in `storageState.json`:

```bash
npm run test:timesheet
```

## How It Works

1. **Login Flow**: Navigates to BambooHR, fills credentials, submits login form. If 2FA/device verification is required, pauses for manual completion. Saves authenticated session to `storageState.json`.

2. **Timesheet Flow**: Uses stored session to access home page, clicks "Add Time Entry", fills two entries (9:00 AM - 12:00 PM, 1:00 PM - 6:00 PM), and saves.

3. **Session Reuse**: Subsequent runs skip login if `storageState.json` exists and session is valid.

## Automation

Example cron entry for daily timesheet (weekdays at 6 PM):

```
0 18 * * 1-5 cd /path/to/timesheet-bot && npm run timesheet
```

## Troubleshooting

**Session expired**: Delete `storageState.json` and run `npm run test:login` to re-authenticate.

**Device verification**: Run with `HEADLESS=false` to complete verification manually. The session will be saved for future headless runs.

**Selector changes**: BambooHR UI updates may break selectors. Check `test-results/` for screenshots and HTML dumps on failure.
