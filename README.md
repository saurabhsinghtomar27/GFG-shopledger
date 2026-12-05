# ShopLedger

ShopLedger is a small Node.js and Express point of sale app for product billing, inventory, Khata credit accounts, reports, and printable GST invoices. The browser interface is in `public/`; API routes are in `routes/`, business logic is in `lib/`, and local records are stored in `data/db.json`.

## Run locally

Install dependencies with `npm install`, then start the app with `npm start`. It listens on port 3000 by default; set `PORT` to choose another port. Run the automated tests with `node --test`.

## Resolved Tickets

### Invoice total and GST breakdown mismatch

**Issue:** Printable invoices recalculated tax with the default GST rate and calculated coupon discounts on subtotal plus tax. Invoice GST and totals could therefore differ from checkout, especially for non-18% HSN items and capped coupons.

**Fix:** `lib/invoice.js` now uses `pricing.computeTotals()` so invoice figures follow checkout’s per-line HSN slabs, subtotal-based coupon and cap, discount-before-tax calculation, CGST/SGST split, and final total.

**Verification:** Invoice tests cover mixed 5%/12% HSN items (#1001), SAVE10 (#1002), the ₹150 SAVE10 cap on a ₹2,240 subtotal (#1004), and 18% items without a coupon (#1008). The invoice route was verified in a temporary copy; the tested order rendered without a reconciliation warning.
![Ticket No 1 Resolution](docs/screenshots/TicketNo1.png)
 

### Order history dates and Khata settlement balances

**Issue:** Orders stored as `DD/MM/YYYY` were sorted lexicographically, and date picker bounds could include or omit the wrong orders. A JSON settlement amount such as `"500"` was added as a string, corrupting the customer balance; nonnumeric amounts could also poison ledger values.

**Fix:** `lib/dates.js` now normalizes stored and picker dates to sortable `YYYY-MM-DD` keys, and `orders.list()` sorts those keys newest first. `getFiscalYear()` uses the normalized key. `ledger.recordSettlement()` converts numeric strings before arithmetic and rejects invalid, non-finite, zero, and negative amounts.

**Verification:** Tests cover mixed date ordering and inclusive ISO filters, fiscal year boundaries, numeric and string settlements, invalid amounts, and Meera’s corrected balance of ₹732.01 after a ₹500 settlement. The UI screenshot below is an issue-reference image, not proof of the fix: its visible order dates are not newest first, the date inputs show 2026 while listed orders are from 2022, and it does not show a Khata settlement. The Apply Filter button is visible, so the screenshot does not establish whether those dates were applied.

![Ticket 2 order-history screenshot showing the reported ordering/date-filter concern](docs/screenshots/ticket-2-order-history.png)

### Last sellable unit rejected and cancellation did not restore stock

**Issue:** `inventory.check()` rejected quantity equal to available sellable stock. Cancellation did not restore stock because its release logic looked for `productId`, while order lines store the product as `id`; it also changed `reserved` instead of restoring the physical stock deducted at checkout.

**Fix:** `inventory.check()` now rejects only quantities greater than sellable stock. `inventory.release()` matches order lines by `id` and restores their quantity to `product.stock`. The existing cancellation status check ensures stock is restored only once.

**Verification:** Tests cover exact remaining stock, reserved units, over-quantity rejection, before/after stock and reserved counts, and duplicate cancellation.

## Test Suite

Run `node --test` from the repository root. The suite covers invoice calculations, order date handling, Khata settlements, and inventory/cancellation behavior.

### Test run screenshot

![Terminal output showing all 25 tests passing](docs/screenshots/node-test-results.png)
 
