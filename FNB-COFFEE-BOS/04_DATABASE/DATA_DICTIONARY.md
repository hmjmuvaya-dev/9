# DATA DICTIONARY

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Spesifikasi Field & Relasi  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

### `Company` (Organization)
- **PK:** `company_id`
- **FK:** —
- **Key Fields:** name, legal_code, currency (IDR), status
- **Constraints:** unique(legal_code)
- **Data Owner:** Owner / Admin

### `BusinessUnit` (Organization)
- **PK:** `bu_id`
- **FK:** company_id
- **Key Fields:** name, unit_type, status
- **Constraints:** unique(company_id, name)
- **Data Owner:** Owner / Admin

### `Department` (Organization)
- **PK:** `department_id`
- **FK:** company_id
- **Key Fields:** code, name, parent_id
- **Constraints:** unique(company_id, code)
- **Data Owner:** HR / Admin

### `Outlet` (Organization)
- **PK:** `outlet_id`
- **FK:** company_id, bu_id
- **Key Fields:** code, name, address, tax_config, status
- **Constraints:** unique(code)
- **Data Owner:** Admin / Ops

### `Warehouse` (Organization)
- **PK:** `warehouse_id`
- **FK:** company_id, outlet_id?
- **Key Fields:** code, name, wh_type, status
- **Constraints:** unique(code)
- **Data Owner:** Warehouse

### `User` (Identity)
- **PK:** `user_id`
- **FK:** employee_id?
- **Key Fields:** email/username, password_hash, mfa_enabled, status
- **Constraints:** unique(email), no plaintext
- **Data Owner:** System Admin

### `Employee` (Identity)
- **PK:** `employee_id`
- **FK:** company_id, department_id
- **Key Fields:** nik_internal, full_name, outlet_home_id, status
- **Constraints:** unique(nik_internal) — sumber tunggal
- **Data Owner:** HR

### `Role` (Identity)
- **PK:** `role_id`
- **FK:** —
- **Key Fields:** code, name, scope_level
- **Constraints:** unique(code)
- **Data Owner:** System Admin

### `Permission` (Identity)
- **PK:** `permission_id`
- **FK:** —
- **Key Fields:** module, action, resource
- **Constraints:** unique(module, action, resource)
- **Data Owner:** System Admin

### `UserRole` (Identity)
- **PK:** `user_role_id`
- **FK:** user_id, role_id, outlet_id?
- **Key Fields:** scope_type, granted_by, expires_at
- **Constraints:** unique(user_id, role_id, outlet_id)
- **Data Owner:** System Admin

### `RolePermission` (Identity)
- **PK:** `role_perm_id`
- **FK:** role_id, permission_id
- **Key Fields:** allowed, condition_json
- **Constraints:** unique(role_id, permission_id)
- **Data Owner:** System Admin

### `ProductCategory` (Product)
- **PK:** `category_id`
- **FK:** parent_id?
- **Key Fields:** code, name, sort_order, active
- **Constraints:** unique(code)
- **Data Owner:** Product Mgr

### `Product` (Product)
- **PK:** `product_id`
- **FK:** category_id
- **Key Fields:** sku, name, base_price, tax_flag, active
- **Constraints:** unique(sku) — sumber tunggal
- **Data Owner:** Product Mgr

### `ProductVariant` (Product)
- **PK:** `variant_id`
- **FK:** product_id
- **Key Fields:** sku_variant, name, price_delta, active
- **Constraints:** unique(sku_variant)
- **Data Owner:** Product Mgr

### `Modifier` (Product)
- **PK:** `modifier_id`
- **FK:** group_id
- **Key Fields:** name, price_delta, ingredient_id?
- **Constraints:** active flag
- **Data Owner:** Product Mgr

### `Menu` (Product)
- **PK:** `menu_id`
- **FK:** outlet_id?
- **Key Fields:** name, channel, effective_from/to
- **Constraints:** status active/draft
- **Data Owner:** Product Mgr

### `MenuItem` (Product)
- **PK:** `menu_item_id`
- **FK:** menu_id, product_id
- **Key Fields:** display_price, available, sort_order
- **Constraints:** unique(menu_id, product_id)
- **Data Owner:** Product Mgr

### `Ingredient` (Recipe)
- **PK:** `ingredient_id`
- **FK:** uom_id
- **Key Fields:** code, name, avg_cost, min_stock, active
- **Constraints:** unique(code)
- **Data Owner:** Warehouse / R&D

### `UnitOfMeasure` (Recipe)
- **PK:** `uom_id`
- **FK:** base_uom_id?
- **Key Fields:** code, name, conversion_factor
- **Constraints:** unique(code)
- **Data Owner:** Admin (P06)

### `Recipe` (Recipe)
- **PK:** `recipe_id`
- **FK:** product_id, variant_id?
- **Key Fields:** code, status, active_version_id
- **Constraints:** unique(code)
- **Data Owner:** R&D / Outlet Mgr

### `RecipeVersion` (Recipe)
- **PK:** `recipe_version_id`
- **FK:** recipe_id
- **Key Fields:** version_no, yield_qty, total_cost, effective_at
- **Constraints:** immutable setelah aktif
- **Data Owner:** R&D / Outlet Mgr

### `RecipeIngredient` (Recipe)
- **PK:** `recipe_ing_id`
- **FK:** recipe_version_id, ingredient_id, uom_id
- **Key Fields:** qty, waste_factor_pct
- **Constraints:** qty > 0
- **Data Owner:** R&D / Outlet Mgr

### `CashierShift` (Sales)
- **PK:** `shift_id`
- **FK:** outlet_id, user_id
- **Key Fields:** opened_at, opening_cash, closed_at, expected_cash, actual_cash, variance
- **Constraints:** 1 shift aktif per kasir/mesin
- **Data Owner:** Cashier / Supv

### `Order` (Sales)
- **PK:** `order_id`
- **FK:** outlet_id, shift_id
- **Key Fields:** order_no, client_tx_id, channel, status, subtotal, discount, tax, total
- **Constraints:** unique(client_tx_id) anti-duplikat
- **Data Owner:** POS (M03/M04)

### `OrderItem` (Sales)
- **PK:** `order_item_id`
- **FK:** order_id, product_id, variant_id?
- **Key Fields:** qty, unit_price, modifiers_json, recipe_version_id, line_cost
- **Constraints:** qty > 0
- **Data Owner:** POS (M04)

### `Transaction` (Sales)
- **PK:** `transaction_id`
- **FK:** order_id
- **Key Fields:** tx_type (sale/refund/void), amount, ref_tx_id?, occurred_at
- **Constraints:** immutable append-only
- **Data Owner:** POS (M03)

### `Payment` (Sales)
- **PK:** `payment_id`
- **FK:** order_id, method_id
- **Key Fields:** amount, reference_no, status, paid_at
- **Constraints:** sum >= total saat paid
- **Data Owner:** POS (M03)

### `PaymentMethod` (Sales)
- **PK:** `method_id`
- **FK:** —
- **Key Fields:** code, name, type (cash/qris/card/transfer), active
- **Constraints:** unique(code)
- **Data Owner:** Finance

### `DailyClosing` (Sales)
- **PK:** `closing_id`
- **FK:** outlet_id, approved_by
- **Key Fields:** business_date, total_sales, total_refund, cash_variance, status
- **Constraints:** unique(outlet_id, business_date)
- **Data Owner:** Outlet Mgr

### `StockItem` (Inventory)
- **PK:** `stock_item_id`
- **FK:** ingredient_id
- **Key Fields:** sku_stock, track_batch, reorder_point
- **Constraints:** unique(ingredient_id)
- **Data Owner:** Warehouse

### `StockLedger` (Inventory)
- **PK:** `ledger_id`
- **FK:** outlet_id, ingredient_id
- **Key Fields:** tx_type, qty_in, qty_out, unit_cost, ref_type, ref_id, occurred_at
- **Constraints:** append-only — sumber riwayat stok
- **Data Owner:** Inventory (M09)

### `StockBalance` (Inventory)
- **PK:** `balance_id`
- **FK:** outlet_id, ingredient_id
- **Key Fields:** on_hand_qty, avg_unit_cost, updated_at
- **Constraints:** unique(outlet_id, ingredient_id)
- **Data Owner:** Inventory (M09)

### `StockMovement` (Inventory)
- **PK:** `movement_id`
- **FK:** source_wh_id, dest_wh_id
- **Key Fields:** doc_no, status, approved_by, moved_at
- **Constraints:** unique(doc_no)
- **Data Owner:** Warehouse

### `StockCount` (Inventory)
- **PK:** `count_id`
- **FK:** outlet_id
- **Key Fields:** count_date, status, variance_value, approved_by
- **Constraints:** tidak mengubah ledger sebelum approval
- **Data Owner:** Warehouse / Mgr

### `WasteRecord` (Inventory)
- **PK:** `waste_id`
- **FK:** outlet_id, ingredient_id
- **Key Fields:** qty, reason_code, cost_est, recorded_by, approved_by
- **Constraints:** qty > 0 + alasan wajib
- **Data Owner:** Barista / Mgr

### `Account` (Finance)
- **PK:** `account_id`
- **FK:** parent_id?
- **Key Fields:** code, name, account_type, normal_balance
- **Constraints:** unique(code)
- **Data Owner:** Finance

### `Journal` (Finance)
- **PK:** `journal_id`
- **FK:** period_id, outlet_id?
- **Key Fields:** journal_no, source_module, ref_id, status, posted_at
- **Constraints:** balance debit = kredit
- **Data Owner:** Finance

### `JournalEntry` (Finance)
- **PK:** `entry_id`
- **FK:** journal_id, account_id
- **Key Fields:** debit, credit, memo
- **Constraints:** debit >= 0, credit >= 0
- **Data Owner:** Finance

### `FinancialPeriod` (Finance)
- **PK:** `period_id`
- **FK:** company_id
- **Key Fields:** year, month, status (open/closed/locked)
- **Constraints:** tidak dapat posting saat locked
- **Data Owner:** Finance

### `AuditLog` (Audit)
- **PK:** `audit_id`
- **FK:** user_id, outlet_id?
- **Key Fields:** action, entity_name, entity_id, before_json, after_json, reason, created_at
- **Constraints:** immutable append-only
- **Data Owner:** Platform (P05)

### `ActivityLog` (Audit)
- **PK:** `activity_id`
- **FK:** user_id
- **Key Fields:** event_type, path, ip_hash, user_agent, created_at
- **Constraints:** append-only
- **Data Owner:** Platform (P05)
