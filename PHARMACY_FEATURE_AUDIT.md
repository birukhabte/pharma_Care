# Pharmacy Management System — Comprehensive Feature Audit

**Audit Date:** 2026-12-04  
**Project Root:** `/home/biruk/pharma_care`  
**Phase 1 Status:** **Completed & Verified (2026-12-04)** — All 9 Phase 1 critical fixes implemented and verified via `server/tests/phase1.test.js` (`4/4` passing) with all pre-existing database records and stock quantities confirmed intact.

---

## Phase 1 Completed Work (Verified 2026-12-04)

1. **Customers API Mounted:** Imported and mounted `server/src/routes/customers.js` at `/api/customers` in `server/src/server.js`.
2. **Live Dashboard Sales Trend:** Replaced hardcoded `2026-03-27..2026-04-02` mock array in `GET /api/dashboard/sales-trend` (`server/src/routes/dashboard.js`) with `fetchSalesTrend30d()`.
3. **Notification Scheduler Fixed:** Updated `server/src/services/notificationScheduler.js` to query `Order` (`status: 'completed'`) instead of the dead `Sale` model, and added deduplication checks (`Notification.exists(...)`) for expiry, daily summary, and slow-moving alerts.
4. **RBAC Fixes:**
   - Added `checkPermission('customers', 'update')` and input validation to `PATCH /api/customers/:id/loyalty` (`customers.js`).
   - Restricted `POST /api/expenses` and `DELETE /api/expenses/:id` to `requireRole('admin')` (`expenses.js`).
   - Restricted `GET /api/reports/audit-logs` to `checkPermission('audit_logs', 'read')` (`reports.js`).
   - Added `'notifications'` resource to `pharmacare/src/lib/permissions.ts` for all roles.
5. **Demo Credentials Disabled in Production:** Updated `AuthForm.tsx` (`showDemoAccounts = process.env.NODE_ENV !== 'production'`).
6. **`costPrice` Snapshot on Sales:** `POST /api/orders` (`orders.js`) now snapshots `costPrice` from `Medicine`/`Product` onto `Order.items`.
7. **Expired Medicine Sale Prevention:** `POST /api/orders` and `POST /api/orders/:id/complete` reject medicines where `expiryDate <= now` with HTTP `400`.
8. **Safe MongoDB Transactions:** Added `server/src/utils/withTransaction.js` (uses native `session.withTransaction()` on replica sets with standalone fallback) and wrapped `orders.js` (`complete`, `return`), `purchaseOrders.js` (`receive`), and `stockMovements.js` (`POST /`).
9. **Automated Integration Tests:** Added `server/tests/phase1.test.js` (`node --test`) covering customers CRUD/RBAC, live `/api/dashboard/sales-trend`, expense/audit-log RBAC, expired-medicine block, `costPrice` snapshot, transactional stock deduction/return, and post-test DB integrity checks.

### Remaining Risks & Next Phases
- **Phases 2–4 Core Capabilities Implemented (2026-12-04):**
  - **Phase 2A:** Fixed `dashboard.js` `lowStock` threshold (`stockQty <= reorderLevel`), `fetchExpiryAlerts` real `batchNumber`, `urgent` notification priority; fixed `publicContent.js` `/search` (`p.unitPrice`); added `paymentMethod` & `amountReceived >= total` validation in `orders.js`; added `direction: 'add' | 'subtract'` + `productId` support in `StockMovement.js`/`stockMovements.js`; wired `/prescriptions` UI (`New Prescription`, `Dispense`, `Mark Partial`, `Print`, `Download` PDF) and backend stock deduction on fill.
  - **Phase 2B:** Implemented `/api/batches` (`batches.js`) with FEFO deduction in `orders.js` and batch recall (`PATCH /api/batches/:id/recall`); removed duplicate `PurchaseOrder.js` `paymentStatus` definition; added `PATCH /api/purchase-orders/:id/payment` and `Supplier.currentBalance` updates; persisted `/settings` Pharmacy/Business/Notifications/Security/Print fields and added `ETB` currency option.
  - **Phase 3:** Added `CashShift.js` & `/api/shifts` (`open`, `close`, `current`) for cashier cash drawer reconciliation; added `creditLimit`/`currentBalance` on `Customer.js` and `customerId` linkage + loyalty/purchase updates in `orders.js`; added `accountant` role to `User.js`, `rbac.js`, and `permissions.ts`; added `/customers` link and removed hardcoded badge in `Sidebar.tsx`; added `auditLogger.js` automatic audit logging on orders, stock movements, expenses, and backups.
  - **Phase 4:** Implemented `/api/backup/export` & non-destructive `/api/backup/restore` (`backup.js`) wired to `/settings` Backup tab (`Backup Now` / `Restore`); added `GET /api/reports/reorder-suggestions` for 30-day velocity reorder forecasting.
- **Verified Tests:** `tests/phase1.test.js` (`4/4` passed) and `tests/phases2_4.test.js` (`3/3` passed); `npx tsc --noEmit --ignoreDeprecations 6.0` passed with `0` errors.
- **Remaining Enhancements (UI-only / Optional):** Dedicated UI pages/panels for viewing Cash Shifts history, Batch management/FEFO table, Purchase Returns, Reorder Suggestions widget, and Customer Credit repayment ledger (backend APIs/models are in place).

---

## Final Summary

| Metric | Count |
|---|---:|
| **Total Features Audited** | **85** |
| **Fully Implemented** | **12** |
| **Partially Implemented** | **48** |
| **Not Implemented** | **25** |
| **Cannot Verify** | **0** |

### Critical Security, Financial, and Inventory Risks
1. **Unmounted Customers API (`Critical`):** `server/src/routes/customers.js` is never imported or mounted in `server/src/server.js`, causing all `/api/customers` calls from `/customers` to fail with `404`.
2. **Non-Transactional Multi-Document Mutations (`Critical`):** Zero MongoDB sessions/transactions (`startSession` / `withTransaction`) exist anywhere in `server/src/`. Sales completion (`orders.js`), returns (`orders.js`), PO receiving (`purchaseOrders.js`), and stock movements (`stockMovements.js`) can leave partial stock/order states on failure.
3. **Hardcoded / Mocked Data & Broken Sub-features (`Critical`):**
   - `GET /api/dashboard/sales-trend` (`server/src/routes/dashboard.js:275-285`) returns a **hardcoded mock array** (`2026-03-27` to `2026-04-02`).
   - `notificationScheduler.js` (`generateDailySalesSummary`, `checkSlowMovingMedicines`) queries the dead `Sale` model instead of `Order`.
   - `/prescriptions` (`pharmacare/src/app/prescriptions/page.tsx`) has **no-op buttons** for New Prescription, Dispense, Mark Partial, Print, and Download.
   - Public storefront `/` (`PublicWebsite.tsx`) has a disconnected `handleAddToCart` and a fake Checkout button that does not call any API.
4. **Security & RBAC Gaps (`Critical`):**
   - `AuthForm.tsx` (`login`) has `showDemoAccounts = true` with hardcoded demo credentials and plaintext passwords.
   - `GET /api/settings` and `PATCH /api/customers/:id/loyalty` have no `checkPermission` guard; `expenses.js` reuses `reports:export` (allowing `inventory_manager` to create/delete expenses); `/api/reports/audit-logs` allows `inventory_manager` access despite `audit_logs:read` being admin-only in `rbac.js`.
   - `AuditLog` is **never written automatically** by any route.
   - `users.js` `PUT /:id` allows downgrading or deactivating the last admin account.
5. **Financial & Inventory Integrity Gaps (`High`):**
   - `Order.items` does not snapshot `costPrice` at sale time (`costPrice` stays `0`), so P&L falls back to current catalog `costPrice` or a fabricated `unitPrice * 0.7`.
   - `orders.js` does not validate `amountReceived >= order.total`, ignores `rule.appliesTo` on tax rules, and never checks `Medicine.expiryDate` to block selling expired stock.
   - `Batch.js` is unused; multi-batch FEFO tracking does not exist.
   - `StockMovement` `adjustment` type always subtracts stock and does not support `Product` (non-medicine) items.

### Features Already Working (Do Not Rebuild)
- Core JWT authentication & login/reset-password flow (`auth.js`, `auth.js` middleware, `AuthForm.tsx`).
- Dashboard summary & metrics aggregation (`GET /api/dashboard/summary`, `metrics` revenue/orders, `top-medicines`, `recent-sales`).
- POS Cart, stock-checked order creation, atomic per-item stock deduction, thermal receipt print & PDF download, full-order cancel & return (`orders.js`, `/sales`).
- Inventory CRUD for Medicines and Products + CSV bulk upload (needs minor `location` fix) + Category creation (`/inventory`, `medicines.js`, `products.js`, `categories.js`).
- Supplier registration, activate/deactivate toggle, PO creation, approval & full receiving (`/suppliers`, `suppliers.js`, `purchaseOrders.js`).
- The 6 core Reports (`Profit & Loss`, `Sales`, `Inventory`, `Expiry`, `Purchase`, `Payment`) with live MongoDB aggregation, date presets, PDF/Excel export, and print (`/reports`, `reports.js`).
- User management CRUD (`/users`, `users.js`), Notifications bell & page (`/notifications`, `notifications.js`), Storefront CMS (`/storefront`, `publicContent.js`), and Pharmacy/Tax Settings persistence (`/settings`, `settings.js`).

### 1. Completed Features (12)
1. Top-selling medicines chart & aggregation (`/dashboard`)
2. Medicine identity fields (`name`, `genericName`, `manufacturer`, `category`, `dosageForm`)
3. POS cart management & stock-limit validation
4. POS receipt generation, printing & PDF download
5. Purchase history & supplier reports
6. Daily sales & gross profit calculation (with noted `costPrice` snapshot caveat)
7. Financial summaries & transaction history (`/reports`)
8. Sales Report (`/reports`)
9. Inventory & Stock Valuation Report (`/reports`)
10. Expiry & Expired Stock Report (`/reports`)
11. Purchase & Supplier Report (`/reports`)
12. Financial & Cash / Payment Report (`/reports`)

### 2. Partially Implemented Features & Missing Functionality (48)
*(Detailed per-feature breakdown in Section 2 tables below.)*
- **Dashboard:** Missing gross profit KPI, pending supplier payables widget, date filter; `sales-trend` returns hardcoded mock data; `lowStock` hardcodes `< 100`.
- **Medicines:** Missing barcode/description fields, `costPrice` input in `/inventory` modal, backend `page` skip, `PUT/PATCH` validation & auto-status update; `PATCH` skips duplicate check.
- **Inventory & Expiry:** `Batch.js` unused (single-batch only); no `Product` `StockMovement` tracking; `adjustment` always subtracts; PO receive doesn't update `costPrice`/expiry on existing medicines; scheduler lacks notification deduplication.
- **POS:** No barcode scanner, batch selection, expiry-block, role-based discount/price limits, split payments, `amountReceived >= total` validation, or partial item returns.
- **Suppliers & POs:** No Edit/Delete supplier UI; backend pagination broken (`skip` missing); no partial delivery `receivedQty` tracking; `Supplier.currentBalance` never updated.
- **Prescriptions:** Backend CRUD exists, but UI New/Dispense/Partial/Print/Download buttons are no-ops; `fill` doesn't deduct stock or create an `Order`.
- **Customers:** Frontend & backend exist, but `customers.js` is **unmounted** in `server.js`; no purchase history link or loyalty auto-earn on checkout.
- **Financials:** `costPrice` not snapshotted on orders; no Expense Edit/Delete UI; expense RBAC uses `reports:export`.
- **Reports:** Stock Movement & Audit Log report endpoints exist in `reports.js` but are not exposed in `/reports` tabs; `sales` `employeeId` & non-UTC+3 timezone grouping bugs.
- **Users & Security:** No `accountant` role; no user password-reset UI; last-admin downgrade not blocked in `PUT`; no login rate limiting; demo credentials shown in UI; `notifications` missing from frontend `permissions.ts`.
- **Settings:** Notifications, Security, Business, Print, and Backup tabs are local-state-only (never persisted or enforced); `Upload Logo` and `Reset` header button are no-ops; `ETB` missing from Business currency dropdown.
- **Advanced:** CSV bulk medicine upload drops `location`; `ExpiryReports.tsx` legacy action buttons are no-ops; `PublicWebsite` cart/checkout is disconnected/fake.

### 3. Completely Missing Features (25)
1. Pending supplier payments widget on Dashboard
2. FEFO (First Expiry, First Out) automatic batch selection
3. Expired medicine sale prevention at POS/Order creation
4. Physical stocktaking & inventory reconciliation workflow
5. Cashier shifts & cash register opening/closing balances / drawer reconciliation
6. Purchase invoices & supplier payment recording (`paidAmount` / `paymentStatus` routes & UI)
7. Purchase returns (`PurchaseReturn` model, routes & UI)
8. Prescription validation & pharmacist approval workflow
9. Prescription-only (`schedule`) medicine enforcement at POS
10. Prescription safety warnings (allergy/interaction/dosage checks)
11. Customer purchase history linkage (`Order.customerId`)
12. Customer credit limits & outstanding credit balances
13. Customer credit payments & payment history
14. Prescription refill reminders
15. `accountant` role in RBAC
16. Login history & user activity log tracking
17. Automatic `AuditLog` recording on sensitive actions (price, stock, refunds, auth)
18. Approval workflows for discounts, refunds & stock write-offs
19. Receipt design & print settings persistence/enforcement
20. Low-stock threshold & expiry alert period enforcement from `Settings`
21. Configurable units & customizable role-permission matrix
22. Automatic reorder suggestions
23. Demand forecasting from sales history
24. Batch traceability & medicine recall management
25. Data backup & restoration (`Backup Now`, `Restore`, `Auto Backup`)

### 4. Critical Bugs & Risks to Fix Immediately
1. Mount `customers.js` at `/api/customers` in `server/src/server.js`.
2. Remove hardcoded mock array in `GET /api/dashboard/sales-trend` and wire `fetchSalesTrend30d()`.
3. Fix `notificationScheduler.js` to query `Order` instead of dead `Sale` model, and add deduplication.
4. Fix `publicContent.js` `/search` (`p.unitPrice` instead of non-existent `p.price`).
5. Wrap stock-mutating workflows (`orders.js` complete/return, `purchaseOrders.js` receive, `stockMovements.js` create) in MongoDB transactions (`mongoose.startSession()`).
6. Snapshot `costPrice` on `Order.items` at checkout, enforce `expiryDate` check on sale, and validate `amountReceived >= total`.
7. Fix `reports.js` `sales` `employeeId` matching (`fullName` vs `_id`) and arbitrary `tzOffsetMinutes` bucketing, and move `/api/reports/audit-logs` behind `audit_logs:read`.
8. Add `'notifications'` to `pharmacare/src/lib/permissions.ts` `Resource` and remove hardcoded `demoCredentials` in production.

### 5. Prioritized Implementation Roadmap
- **Phase 1 — Critical Bug & Security Fixes (Immediate):** Mount `/api/customers`; fix `dashboard.js` `sales-trend`, `lowStock` threshold, and `publicContent.js` price; fix `notificationScheduler.js` (`Order` + dedup); fix `expenses` & `audit-logs` RBAC; disable hardcoded demo credentials in production; snapshot `costPrice` on `Order.items` and block expired medicine sales; add MongoDB transactions; add automated backend/API tests.
- **Phase 2 — Core Pharmacy Workflows (High):** Wire `/prescriptions` New/Dispense/Partial/Print buttons and link dispensing to `Order` + stock deduction; implement multi-batch `Batch.js` CRUD + FEFO selection; fix `StockMovement` positive/negative adjustments and `Product` movement tracking; wire `/settings` tabs to `Settings.js` and enforce thresholds/receipt config; implement supplier payments & PO partial receiving.
- **Phase 3 — Financial & Customer Completeness (Medium):** Implement Cashier Shifts & Cash Drawer Reconciliation; add Customer `Order` linkage, credit limits, and payment history; add `accountant` role and automatic `AuditLog` middleware; add Purchase Returns and Expense Edit/Delete UI; wire Public Storefront cart/checkout or clearly separate catalog vs. ordering.
- **Phase 4 — Advanced Capabilities (Low/Strategic):** Automated database backup & restore; physical stocktaking/reconciliation module; barcode scanner hardware integration; automatic reorder suggestions, demand forecasting, and batch recall management.

---

## 1. Project Architecture & Environment

### Technologies
- **Frontend (`pharmacare/`):** Next.js `16.2.2` (App Router, Webpack dev/build), React `19.2.4`, TypeScript `6.0.2`, Tailwind CSS `4.2.2`, `lucide-react`, `recharts` `^3.8.1`, `react-hook-form`, `sonner`, `jspdf` + `jspdf-autotable`, `xlsx`.
- **Backend (`server/`):** Node.js + Express `4.18.2`, Mongoose `8.0.3` (MongoDB), `jsonwebtoken` `9.0.2`, `bcryptjs` `2.4.3`, `express-validator` `7.0.1`, `node-cron` `3.0.3`, `cors`, `dotenv`.

### Modules, Routes & Pages
- **Backend (`server/src/server.js`):** Mounts `/api/auth`, `/api/public-content`, `/api/medicines`, `/api/dashboard`, `/api/suppliers`, `/api/prescriptions`, `/api/purchase-orders`, `/api/stock-movements`, `/api/notifications`, `/api/settings`, `/api/audit-logs`, `/api/products`, `/api/categories`, `/api/orders`, `/api/users`, `/api/reports`, `/api/expenses`. (`customers.js` exists in `server/src/routes/customers.js` but is **not mounted**.)
- **Frontend (`pharmacare/src/app/`):** `/`, `/login`, `/sign-up-login-screen` (redirects to `/login`), `/dashboard`, `/inventory`, `/inventory/stock-movements`, `/medicine-management` (unlinked in sidebar), `/sales`, `/suppliers`, `/prescriptions`, `/customers` (unlinked in sidebar), `/notifications` (hidden in sidebar due to missing `notifications` permission), `/reports`, `/users`, `/storefront`, `/settings`.

### Database Models & Constraints
- Active models: `User` (`email` unique), `Medicine` (non-unique indexes), `Product` (`sku` unique), `Category` (`{ name, type }` unique), `Order` (`orderNumber` unique), `PurchaseOrder` (`orderNumber` unique; duplicate `paymentStatus`/`paidAmount` definition), `Supplier`, `Prescription` (`prescriptionNumber` unique; `saleId` refs `Sale`), `Customer` (`phone` unique), `StockMovement`, `Expense`, `Settings`, `Notification` (TTL on read), `AuditLog` (1-year TTL), `PublicItem`.
- Unused/dead models: `Batch.js`, `Sale.js`.
- Database migrations/seeds: `server/src/scripts/migrate.js`, `seedData.js`, `seedAllData.js`, `seedProducts.js`.

### Authentication, Roles & Permissions
- JWT Bearer auth (`server/src/middleware/auth.js`) + Next.js cookie proxy (`pharmacare/src/proxy.ts`).
- RBAC (`server/src/middleware/rbac.js` & `pharmacare/src/lib/permissions.ts`): 4 roles (`admin`, `pharmacist`, `inventory_manager`, `cashier`).

### Testing & Deployment Configuration
- **Tests Verified:** Searched `pharmacare/src` and `server/src` for `*test*` and `*spec*` — **0 automated unit/integration test files exist**.
- **Typecheck Verified:** `cd pharmacare && npx tsc --noEmit --ignoreDeprecations 6.0` exited with code `0` (0 TypeScript errors).
- **Deployment Config:** `ecosystem.config.js` (PM2 config for `pharmacare-backend` on port `5001` and `pharmacare-frontend` on port `3000`), `deploy.sh`, `start-optimized.sh`, `run-app.sh`.

---

## 2. Detailed Feature Audit (Sections A–L)

### A. Dashboard
| Feature | Status | Evidence | Missing Work | Priority |
|---|---|---|---|---|
| Daily sales & business performance | Partially implemented | `server/src/routes/dashboard.js` (`fetchMetrics` L26-135, `GET /summary` L237-262); `pharmacare/src/app/dashboard/page.tsx` & `DashboardMetrics.tsx` | Gross profit is not calculated or displayed on Dashboard; metric cards have `cursor-pointer` without `onClick` | High |
| Low-stock & near-expiry alerts | Partially implemented | `dashboard.js` (`fetchMetrics` L58-82, `fetchExpiryAlerts` L168-197); `ExpiryAlertList.tsx` | `lowStock` hardcodes `stockQty < 100` regardless of `reorderLevel`; `expiry-alerts` sets `batchNo: 'N/A'`; list items and "View All" button have no `onClick` | High |
| Recent sales & purchases | Partially implemented | `dashboard.js` (`GET /recent-sales` L320-343); `RecentSalesTable.tsx` (unused on `/dashboard/page.tsx`, contains mock fallback) | Recent purchases are not shown on Dashboard; `RecentSalesTable.tsx` action buttons have no handlers | Medium |
| Top-selling medicines | Fully implemented | `dashboard.js` (`GET /top-medicines` L298-318, `fetchSummary` top medicines); `TopMedicinesChart.tsx` | None (note: global 15s cache is not invalidated on checkout) | Low |
| Pending supplier payments | Not implemented | `dashboard.js` (no `PurchaseOrder` import or query); `dashboard/page.tsx` | Add pending supplier payables KPI/widget backed by `PurchaseOrder` unpaid balances | High |
| Dashboard data accuracy & date filtering | Partially implemented | `dashboard.js` (`GET /sales-trend` L275-285; `getCached` L12-24); `SalesTrendChart.tsx` | `GET /api/dashboard/sales-trend` returns hardcoded mock array (`2026-03-27`..`2026-04-02`) instead of `fetchSalesTrend30d()`; no dashboard date range filter; cache not invalidated on writes | Critical |

### B. Medicine Management
| Feature | Status | Evidence | Missing Work | Priority |
|---|---|---|---|---|
| Medicine name, generic name, brand, category, dosage form | Fully implemented | `server/src/models/Medicine.js` (L3-62); `server/src/routes/medicines.js`; `pharmacare/src/app/inventory/page.tsx` | None | Low |
| Strength, barcode, unit, medicine description | Partially implemented | `Medicine.js` (`dosageForm`, `strength`, `hsnCode`); `inventory/page.tsx` (`unit`, `sku`) | No dedicated `barcode` or `description` field on `Medicine`; `/inventory` modal lacks `strength` input | Medium |
| Purchase price & selling price | Partially implemented | `Medicine.js` (`costPrice`, `unitPrice`); `inventory/page.tsx` (`handleSaveItem` L345-397) | `/inventory` Add/Edit modal has no `costPrice` input (hardcodes `costPrice: price * 0.7`); `/medicine-management` uses mock fallbacks | High |
| Medicine search, filtering, pagination & editing | Partially implemented | `medicines.js` (`GET /` L54-85, `PUT /:id` L189, `PATCH /:id` L239); `inventory/page.tsx` | Backend `GET /api/medicines` ignores `page` `.skip()`; `PUT`/`PATCH` lack `express-validator`; `/medicine-management` has no-op `Eye`/`Import`/`Export` buttons | Medium |
| Duplicate medicine prevention | Partially implemented | `medicines.js` (`findDuplicateMedicine`, called in `POST /` L166 and `PUT /:id` L194) | `PATCH /:id` skips `findDuplicateMedicine`; no database unique compound constraint | Medium |
| Medicine status & configurable settings | Partially implemented | `Medicine.js` (`status` enum L53-57); `medicines.js` (`PUT`/`PATCH`); `Settings.js` (`lowStockThreshold`) | Updating `stockQty` via `PUT`/`PATCH` does not auto-recalculate `status`; `Settings.lowStockThreshold` is not used | Medium |

### C. Inventory and Expiry Management
| Feature | Status | Evidence | Missing Work | Priority |
|---|---|---|---|---|
| Batch-level inventory tracking | Partially implemented | `server/src/models/Batch.js` (unused); `Medicine.js` (`batchNumber`, `expiryDate`) | `Batch.js` is unused by all routes; no `/api/batches` endpoints; medicines only hold one batch string | Critical |
| Batch number, manufacturing date, expiry date | Partially implemented | `Medicine.js` (`batchNumber`, `productionDate`, `expiryDate`); `inventory/page.tsx` | Only 1 batch/expiry per `Medicine`; `Product.js` has no batch/expiry fields | High |
| Stock receiving & automatic stock updates | Partially implemented | `server/src/routes/purchaseOrders.js` (`PATCH /:id/receive` L110-265) | Existing medicine receive does not update `costPrice`, `productionDate`, or `expiryDate`; no `StockMovement` for `Product`; no DB transaction | High |
| FEFO (First Expiry, First Out) stock selection | Not implemented | `orders.js`, `Batch.js` | Implement multi-batch storage and automatic FEFO batch selection during POS checkout | High |
| Low-stock & expiry notifications | Partially implemented | `server/src/services/notificationScheduler.js` (L12-78); `notifications.js` | No deduplication (spams on restart/cron); ignores `Product` stock; `generateDailySalesSummary` & `checkSlowMovingMedicines` query dead `Sale` model | High |
| Expired medicine sale prevention | Not implemented | `server/src/routes/orders.js` (`POST /` L229-255, `POST /:id/complete` L362) | Block adding/completing orders for medicines where `expiryDate < now` | Critical |
| Damaged, lost & returned stock management | Partially implemented | `StockMovement.js` (`type` enum: `in`, `out`, `adjustment`, `return`, `expired`, `damaged`); `/inventory/stock-movements` | `lost` type missing; `StockMovement` only supports `Medicine` (not `Product`) | Medium |
| Stock adjustments with reasons & audit history | Partially implemented | `server/src/routes/stockMovements.js` (`POST /` L61-115); `/inventory/stock-movements/page.tsx` | `type === 'adjustment'` always subtracts stock (`previousStock - qty`); no `AuditLog` entries created; non-transactional | High |
| Physical stocktaking & inventory reconciliation | Not implemented | None | Build stocktake session model, count entry UI, variance calculation, and approval-based adjustment | Medium |
| Inventory valuation & stock movement history | Partially implemented | `reports.js` (`GET /inventory` L306); `stockMovements.js` (`GET /` L9); `/inventory/stock-movements/page.tsx` | History UI hardcodes `limit: 100` with no pagination or search; valuation uses `unitPrice * 0.7` fallback when `costPrice` is `0` | Medium |

### D. Point of Sale (POS)
| Feature | Status | Evidence | Missing Work | Priority |
|---|---|---|---|---|
| Fast medicine search & barcode scanning | Partially implemented | `pharmacare/src/app/sales/page.tsx` (search input); `Medicine.js` | No dedicated barcode field or hardware barcode scanner listener/workflow | Medium |
| Cart management & quantity validation | Fully implemented | `sales/page.tsx` (`addToCart`, stock cap checks); `orders.js` (`POST /` stock check L244-249) | None | Low |
| Automatic stock deduction | Partially implemented | `orders.js` (`POST /:id/complete` L378-489 with manual `rollbackStock`) | Wrap in MongoDB transaction; create `StockMovement` entries on sale completion | Critical |
| Batch selection & expiry validation | Not implemented | `orders.js`, `sales/page.tsx` | Add batch selector / FEFO and block expired batch sales | High |
| Discounts & price permissions | Partially implemented | `sales/page.tsx` (discount input); `orders.js` (`discount` field) | Enforce role-based max discount / price override permissions on backend | High |
| Cash, bank transfer, mobile money & split payments | Partially implemented | `Order.js` (`paymentMethod`: `cash`, `card`, `mobile`); `orders.js`; `sales/page.tsx` | Add split payment support; validate `amountReceived >= order.total` on backend | High |
| Receipt generation & printing | Fully implemented | `sales/page.tsx` (`window.print()`, PDF download via `jspdf` with itemized taxes) | None (configurable header/footer from `Settings` print tab is missing) | Low |
| Customer returns, refunds & sales cancellation | Partially implemented | `orders.js` (`POST /:id/cancel` L603, `POST /:id/return` L643); `sales/page.tsx` | Add partial/item-level returns; create `StockMovement` for returned `Product` items; wrap return in DB transaction | High |
| Cashier shifts & transaction history | Partially implemented | `sales/page.tsx` (`CashierView` order list with date/status filters) | Add pagination & search to `CashierView` history; fix `Today` KPI labels summing all history; build Cashier Shift / Register open-close feature | High |

### E. Supplier and Purchasing Management
| Feature | Status | Evidence | Missing Work | Priority |
|---|---|---|---|---|
| Supplier registration & management | Partially implemented | `Supplier.js`; `suppliers.js`; `pharmacare/src/app/suppliers/page.tsx` | Add Edit Supplier & Delete Supplier UI; fix `suppliers.js` `GET /` `.skip()` pagination; replace hardcoded categories in `AddSupplierModal` | Medium |
| Purchase orders & purchase order status | Partially implemented | `PurchaseOrder.js`; `purchaseOrders.js` (`POST`, `PATCH /approve`, `PATCH /receive`) | Enforce valid status transitions in `approve` (block cancelled/received) & `receive` (block draft/cancelled); remove duplicate `paymentStatus` schema block | Medium |
| Goods receiving & partial deliveries | Partially implemented | `purchaseOrders.js` (`PATCH /:id/receive` L110-265); `suppliers/page.tsx` | Track per-item `receivedQty` to support true partial deliveries without double-counting | High |
| Purchase invoices & supplier payments | Not implemented | `PurchaseOrder.js` (`paymentStatus`, `paidAmount` fields only) | Add supplier payment recording endpoints, invoice number tracking, and payment UI | High |
| Supplier balances & outstanding debts | Partially implemented | `Supplier.js` (`currentBalance`, `creditLimit`); `reports.js` (`GET /purchases`, `GET /suppliers`) | Update `Supplier.currentBalance`, `totalOrders`, `totalPurchaseAmount` on PO receive & supplier payment | High |
| Purchase returns & stock adjustments | Not implemented | None | Create `PurchaseReturn` model, stock deduction + supplier credit note endpoints, and UI | Medium |
| Purchase history & supplier reports | Fully implemented | `suppliers/page.tsx` (PO table); `reports.js` (`GET /purchases`); `reports/page.tsx` | Add pagination & search/filter to PO table on `/suppliers` | Low |

### F. Prescription and Dispensing
| Feature | Status | Evidence | Missing Work | Priority |
|---|---|---|---|---|
| Prescription registration & patient information | Partially implemented | `Prescription.js`; `prescriptions.js` (`POST /`); `pharmacare/src/app/prescriptions/page.tsx` | `newPrescription` button in UI (L238-241) has no `onClick`; `api.createPrescription` unused | Critical |
| Prescribed medicine, dosage & dispensing records | Partially implemented | `Prescription.js` (`medicines[]`); `prescriptions/page.tsx` (detail modal) | `dispenseButton` (L518), `markPartialButton` (L521), `Print` (L390), `Download` (L393) have no `onClick` handlers | Critical |
| Prescription validation & pharmacist approval | Not implemented | `prescriptions.js` | Add pharmacist verification/approval status and workflow before dispensing | High |
| Prescription-only medicine restrictions | Not implemented | `Medicine.js` (`schedule` enum); `orders.js` | Enforce prescription requirement in POS/orders for scheduled (`H`, `H1`, `X`) medicines & `Settings.requirePrescription` | High |
| Dispensing history & prescription status | Partially implemented | `prescriptions.js` (`GET /`, `PATCH /:id/fill` L88) | `fill` does not deduct stock, check prescription `expiryDate`, or link `Order` (`saleId` refs dead `Sale` model); add refill tracking | High |
| Prescription-related warnings & safety checks | Not implemented | None | Add drug interaction, duplicate therapy, dosage limit, and patient allergy checks | Medium |

### G. Customer Management
| Feature | Status | Evidence | Missing Work | Priority |
|---|---|---|---|---|
| Customer registration & contact information | Partially implemented | `Customer.js`; `customers.js`; `pharmacare/src/app/customers/page.tsx` | **Mount `customers.js` in `server.js`** (currently 404); add `/customers` link to `Sidebar.tsx`; make email optional in UI form | Critical |
| Purchase history | Not implemented | `Order.js` (no `customerId`); `customers/page.tsx` (`PurchaseHistory` unused) | Link `Order` to `Customer._id` and display itemized purchase history in customer detail modal | Medium |
| Customer credit limits & outstanding balances | Not implemented | `Customer.js` (no `creditLimit`/`currentBalance`) | Add credit limit, balance tracking, and credit sale option at POS | Medium |
| Customer payments & payment history | Not implemented | None | Add customer credit repayment endpoints and payment ledger UI | Medium |
| Loyalty points & discounts | Partially implemented | `customers.js` (`PATCH /:id/loyalty` L95); `Settings.js` (`loyaltyEnabled`) | Add RBAC & validation to `PATCH /:id/loyalty`; auto-award/redeem points during `orders.js` checkout | Medium |
| Prescription refill reminders | Not implemented | `Prescription.js`, `notificationService.js` | Add refill schedule & automated reminder notifications | Low |

### H. Financial Management
| Feature | Status | Evidence | Missing Work | Priority |
|---|---|---|---|---|
| Daily sales & gross profit calculations | Fully implemented | `dashboard.js` (`/metrics`); `reports.js` (`/sales`, `/profit-loss`); verified matching live DB totals (`372.06`, `2` orders) | Snapshot `costPrice` at sale time for historical accuracy | Low |
| Cost of goods sold (COGS) | Partially implemented | `Order.js` (`costPrice` field); `reports.js` (`/profit-loss` L256) | `orders.js` `POST /` never populates `costPrice` on order items, forcing fallback to current catalog or `0.7 * price` | High |
| Operating expenses & expense categories | Partially implemented | `Expense.js`; `expenses.js`; `reports/page.tsx` (`Add Expense` modal) | Add `PUT` & `DELETE` UI; fix RBAC in `expenses.js` (currently uses `reports:export`) | Medium |
| Cash register opening & closing balances | Not implemented | None | Create `CashShift` / `RegisterDrawer` model, open/close shift APIs, and cashier UI | High |
| Cash reconciliation & payment tracking | Partially implemented | `reports.js` (`GET /payments`); `reports/page.tsx` | Add expected vs. counted cash reconciliation at shift close | High |
| Supplier debts & customer credit balances | Partially implemented | `reports.js` (`/purchases`, `/suppliers`); `Supplier.js` | Wire `Supplier.currentBalance` updates and add customer credit balances | High |
| Financial summaries & transaction history | Fully implemented | `reports/page.tsx`; `reports.js` (`/profit-loss`, `/sales`, `/purchases`, `/payments`); `exportReport.ts` | None | Low |

### I. Reports
| Feature | Status | Evidence | Missing Work | Priority |
|---|---|---|---|---|
| 1. Sales and Profit Report | Fully implemented | `reports.js` (`/sales`, `/profit-loss`); `reports/page.tsx`; `exportReport.ts` | Fix `/sales` `employeeId` match (`fullName` vs `_id`) and non-UTC+3 `tzOffsetMinutes` trend bucketing | Medium |
| 2. Inventory and Stock Valuation Report | Fully implemented | `reports.js` (`/inventory`); `reports/page.tsx` | None | Low |
| 3. Expiry and Expired Stock Report | Fully implemented | `reports.js` (`/expiry`); `reports/page.tsx` | None | Low |
| 4. Purchase and Supplier Report | Fully implemented | `reports.js` (`/purchases`); `reports/page.tsx` | None | Low |
| 5. Financial and Cash Report | Fully implemented | `reports.js` (`/payments`, `/profit-loss`); `reports/page.tsx` | None | Low |
| 6. Medicine Movement and Audit Report | Partially implemented | `reports.js` (`/stock-adjustments` L815, `/audit-logs` L989); `auditLogs.js` | Re-expose Medicine Movement & Audit Log reports in `/reports` UI (or dedicated `/audit-logs` page); restrict `/reports/audit-logs` to `audit_logs:read`; auto-populate `AuditLog` | High |

### J. User Management and Security
| Feature | Status | Evidence | Missing Work | Priority |
|---|---|---|---|---|
| Owner, pharmacist, cashier, inventory manager, accountant roles | Partially implemented | `User.js`; `rbac.js`; `permissions.ts`; `RoleIndicator.tsx` | Add `accountant` role; add `'cashier'` styles in `RoleIndicator.tsx`; add `'notifications'` to `permissions.ts` | Medium |
| Role-based permissions enforced on frontend & backend | Partially implemented | `rbac.js`; `PersistentShell.tsx`; `permissions.ts` | Protect `GET /api/settings`, `PATCH /api/customers/:id/loyalty`, `GET /api/dashboard/*`; fix `expenses.js` & `/reports/audit-logs` permissions | Critical |
| User creation, editing, deactivation & password management | Partially implemented | `users.js`; `pharmacare/src/app/users/page.tsx` | Wire `api.updateUserPassword` in `/users` UI; block downgrading/deactivating last admin in `PUT /api/users/:id`; unify min password length (8 chars) | High |
| Login history & activity logs | Not implemented | `User.js` (`lastLogin` only) | Record login history entries (timestamp, IP, user-agent, success/failure) and add viewer | Medium |
| Audit logs for price changes, stock adjustments, refunds & sensitive actions | Not implemented | `AuditLog.js`; `auditLogs.js` (manual `POST` only) | Auto-write `AuditLog` on login, price edits, stock adjustments, PO approvals, refunds, cancellations, and user/settings changes | Critical |
| Approval workflows for restricted operations | Partially implemented | `purchaseOrders.js` (`PATCH /:id/approve`) | Add manager/pharmacist approval workflows for high discounts, refunds, and stock write-offs | Medium |
| Secure authentication, input validation & protection against unauthorized access | Partially implemented | `auth.js`; `auth.js` middleware; `AuthForm.tsx` | Remove hardcoded `demoCredentials` in production; add login rate-limiting/lockout; replace raw `req.body` spreads with `express-validator` allowlists | Critical |

### K. Customization and Settings
| Feature | Status | Evidence | Missing Work | Priority |
|---|---|---|---|---|
| Pharmacy name, logo, address & contact information | Partially implemented | `Settings.js`; `settings.js`; `pharmacare/src/app/settings/page.tsx` | Persist `pharmacyLicense`, `address`, `city`, `state`, `zipCode`, `logo`; implement `Upload Logo` handler | Medium |
| Currency, tax settings & date formats | Partially implemented | `Settings.js`; `settings.js`; `settings/page.tsx` | Add `ETB` to Business tab currency `<select>`; implement configurable date format | Medium |
| Receipt design & printing settings | Not implemented | `Settings.js` (`receiptPrefix`, `receiptFooter`); `settings/page.tsx` (Print tab local-only) | Persist Print tab settings and apply them in `/sales` receipt template | Medium |
| Low-stock thresholds & expiry alert periods | Not implemented | `Settings.js` (`lowStockThreshold`, `expiryAlertDays`) | Expose in `/settings` UI, persist, and enforce in `dashboard.js` and `notificationScheduler.js` | High |
| Configurable medicine categories & units | Partially implemented | `Category.js`; `categories.js`; `/inventory` Add Category modal | Add Category Edit/Delete UI; add configurable medicine Units management | Low |
| User roles & permissions | Not implemented | `rbac.js`; `permissions.ts` (static maps) | Build DB-backed role-permission configuration if dynamic customization is required | Low |
| Business settings changeable without modifying source code | Partially implemented | `settings/page.tsx` (`handleSave` L263-286) | Persist Notifications, Security, Business, and Backup tabs; fix header `Reset` button (currently no-op) | Medium |

### L. Advanced Features
| Feature | Status | Evidence | Missing Work | Priority |
|---|---|---|---|---|
| Automatic reorder suggestions | Not implemented | `Settings.js` (`autoReorderEnabled`, `reorderPoint` unused) | Compute reorder suggestions from `stockQty <= reorderLevel` and sales velocity | Medium |
| Demand forecasting based on sales history | Not implemented | None | Implement moving-average / seasonal demand forecasting from `Order` history | Low |
| Barcode scanner integration | Not implemented | None | Add barcode field on `Medicine`/`Product` and keyboard-wedge/camera scanner support in POS & Inventory | Medium |
| Batch traceability & medicine recall management | Not implemented | `Batch.js` (`'recalled'` enum unused) | Implement batch CRUD, lot lookup by customer/order, and recall quarantine workflow | Medium |
| Automated notifications | Partially implemented | `notificationScheduler.js`; `notificationService.js`; `Topbar.tsx`; `/notifications` | Fix `Sale` -> `Order` in scheduler, add deduplication, wire `notifications` in `permissions.ts` so Sidebar link works | High |
| Data backup & restoration | Not implemented | `Settings.js` (`autoBackupEnabled`); `settings/page.tsx` (Backup tab buttons are no-ops) | Build authenticated JSON/mongodump backup export, restore endpoint, and scheduled backup job | High |
| Import/export of medicine & inventory data | Partially implemented | `BulkUploadPanel.tsx`; `exportReport.ts`; `customers/page.tsx` | Fix `BulkUploadPanel.tsx` dropping `location` on medicine import; fix CSV quoting in `customers/page.tsx`; wire `Import/Export` in `/medicine-management` | Medium |
| Performance, usability & responsive design | Partially implemented | `tsc --noEmit` (0 errors); Tailwind responsive layouts; `TablePagination` | Add automated test suite (currently 0 tests); add pagination to `/sales`, `/suppliers`, `/prescriptions`, `/notifications`; fix silent `catch` blocks | High |
