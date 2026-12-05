# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a small Node.js and Express point of sale app. `server.js` creates the app and mounts API routers from `routes/`. Business logic lives in `lib/`: pricing, coupons, tax, inventory, orders, ledger, reports, date helpers, JSON storage, and invoice rendering. The browser interface is in `public/` (`index.html`, `js/app.js`, `css/style.css`). `config.js` contains shop, tax, inventory, and coupon settings. `data/db.json` is the app's local data store. `docs/` contains architecture documentation. No test directory is currently present.

## Build, Test, and Development Commands

- `npm start` — start the Express server at the configured port (3000 by default).
- `npm test` — currently a placeholder that exits with an error; no test suite is configured.

There is no build script or documented lint/format command. Dependencies must be installed before starting the app; do not treat `npm test` as a passing verification step.

## Coding Style & Naming Conventions

Follow the existing CommonJS JavaScript style: two-space indentation, semicolons, single-quoted strings, and `var` declarations. Use lower camel case for functions and variables, and descriptive file names such as `pricing.js` or `customers.js`. Express route files export a router with `module.exports`; reusable logic belongs in `lib/` and should be called by route handlers. Keep response and persisted data shapes consistent with existing code. There is no formatter or linter configured.

## Testing Guidelines

No framework, test files, or coverage threshold are present. For future tests, add a dedicated test directory and use descriptive names that identify the behavior under test (for example, `pricing.test.js`). Until a test runner is configured, review changes manually and document any verification performed; avoid claiming `npm test` validates behavior.

## Commit & Pull Request Guidelines

Git metadata is not available in this checkout, so repository-specific commit conventions could not be verified. Use concise imperative commit subjects (for example, `Fix invoice GST calculation`). Pull requests should explain the behavior change, list affected routes/modules, include reproduction or verification steps, and attach UI screenshots for browser-facing changes. Call out data format changes because the app persists state in `data/db.json`.

## Security & Configuration Tips

Treat `config.js` as sensitive: it contains an admin key and shop details. Avoid committing real credentials or customer data. Changes to `data/db.json` affect application state; use representative test data and take care to preserve its existing top-level structure and IDs.
