# MASTER ENTITY REGISTRY

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** DF1-12  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

| Domain | Entitas | PK | FK | Field Kunci | Constraints | Owner |
|---|---|---|---|---|---|---|
| Organization | `Company` | `company_id` | — | name, legal_code, currency (IDR), status | unique(legal_code) | Owner / Admin |
| Organization | `BusinessUnit` | `bu_id` | company_id | name, unit_type, status | unique(company_id, name) | Owner / Admin |
| Organization | `Department` | `department_id` | company_id | code, name, parent_id | unique(company_id, code) | HR / Admin |
| Organization | `Outlet` | `outlet_id` | company_id, bu_id | code, name, address, tax_config, status | unique(code) | Admin / Ops |
| Organization | `Warehouse` | `warehouse_id` | company_id, outlet_id? | code, name, wh_type, status | unique(code) | Warehouse |
| Identity | `User` | `user_id` | employee_id? | email/username, password_hash, mfa_enabled, status | unique(email), no plaintext | System Admin |
| Identity | `Employee` | `employee_id` | company_id, department_id | nik_internal, full_name, outlet_home_id, status | unique(nik_internal) — sumber tunggal | HR |
| Identity | `Role` | `role_id` | — | code, name, scope_level | unique(code) | System Admin |
| Identity | `Permission` | `permission_id` | — | module, action, resource | unique(module, action, resource) | System Admin |
| Identity | `UserRole` | `user_role_id` | user_id, role_id, outlet_id? | scope_type, granted_by, expires_at | unique(user_id, role_id, outlet_id) | System Admin |
| Identity | `RolePermission` | `role_perm_id` | role_id, permission_id | allowed, condition_json | unique(role_id, permission_id) | System Admin |
| Product | `ProductCategory` | `category_id` | parent_id? | code, name, sort_order, active | unique(code) | Product Mgr |
| Product | `Product` | `product_id` | category_id | sku, name, base_price, tax_flag, active | unique(sku) — sumber tunggal | Product Mgr |
| Product | `ProductVariant` | `variant_id` | product_id | sku_variant, name, price_delta, active | unique(sku_variant) | Product Mgr |
| Product | `Modifier` | `modifier_id` | group_id | name, price_delta, ingredient_id? | active flag | Product Mgr |
| Product | `Menu` | `menu_id` | outlet_id? | name, channel, effective_from/to | status active/draft | Product Mgr |
| Product | `MenuItem` | `menu_item_id` | menu_id, product_id | display_price, available, sort_order | unique(menu_id, product_id) | Product Mgr |
| Recipe | `Ingredient` | `ingredient_id` | uom_id | code, name, avg_cost, min_stock, active | unique(code) | Warehouse / R&D |
| Recipe | `UnitOfMeasure` | `uom_id` | base_uom_id? | code, name, conversion_factor | unique(code) | Admin (P06) |
| Recipe | `Recipe` | `recipe_id` | product_id, variant_id? | code, status, active_version_id | unique(code) | R&D / Outlet Mgr |
| Recipe | `RecipeVersion` | `recipe_version_id` | recipe_id | version_no, yield_qty, total_cost, effective_at | immutable setelah aktif | R&D / Outlet Mgr |
| Recipe | `RecipeIngredient` | `recipe_ing_id` | recipe_version_id, ingredient_id, uom_id | qty, waste_factor_pct | qty > 0 | R&D / Outlet Mgr |
| Sales | `CashierShift` | `shift_id` | outlet_id, user_id | opened_at, opening_cash, closed_at, expected_cash, actual_cash, variance | 1 shift aktif per kasir/mesin | Cashier / Supv |
| Sales | `Order` | `order_id` | outlet_id, shift_id | order_no, client_tx_id, channel, status, subtotal, discount, tax, total | unique(client_tx_id) anti-duplikat | POS (M03/M04) |
| Sales | `OrderItem` | `order_item_id` | order_id, product_id, variant_id? | qty, unit_price, modifiers_json, recipe_version_id, line_cost | qty > 0 | POS (M04) |
| Sales | `Transaction` | `transaction_id` | order_id | tx_type (sale/refund/void), amount, ref_tx_id?, occurred_at | immutable append-only | POS (M03) |
| Sales | `Payment` | `payment_id` | order_id, method_id | amount, reference_no, status, paid_at | sum >= total saat paid | POS (M03) |
| Sales | `PaymentMethod` | `method_id` | — | code, name, type (cash/qris/card/transfer), active | unique(code) | Finance |
| Sales | `DailyClosing` | `closing_id` | outlet_id, approved_by | business_date, total_sales, total_refund, cash_variance, status | unique(outlet_id, business_date) | Outlet Mgr |
| Inventory | `StockItem` | `stock_item_id` | ingredient_id | sku_stock, track_batch, reorder_point | unique(ingredient_id) | Warehouse |
| Inventory | `StockLedger` | `ledger_id` | outlet_id, ingredient_id | tx_type, qty_in, qty_out, unit_cost, ref_type, ref_id, occurred_at | append-only — sumber riwayat stok | Inventory (M09) |
| Inventory | `StockBalance` | `balance_id` | outlet_id, ingredient_id | on_hand_qty, avg_unit_cost, updated_at | unique(outlet_id, ingredient_id) | Inventory (M09) |
| Inventory | `StockMovement` | `movement_id` | source_wh_id, dest_wh_id | doc_no, status, approved_by, moved_at | unique(doc_no) | Warehouse |
| Inventory | `StockCount` | `count_id` | outlet_id | count_date, status, variance_value, approved_by | tidak mengubah ledger sebelum approval | Warehouse / Mgr |
| Inventory | `WasteRecord` | `waste_id` | outlet_id, ingredient_id | qty, reason_code, cost_est, recorded_by, approved_by | qty > 0 + alasan wajib | Barista / Mgr |
| Finance | `Account` | `account_id` | parent_id? | code, name, account_type, normal_balance | unique(code) | Finance |
| Finance | `Journal` | `journal_id` | period_id, outlet_id? | journal_no, source_module, ref_id, status, posted_at | balance debit = kredit | Finance |
| Finance | `JournalEntry` | `entry_id` | journal_id, account_id | debit, credit, memo | debit >= 0, credit >= 0 | Finance |
| Finance | `FinancialPeriod` | `period_id` | company_id | year, month, status (open/closed/locked) | tidak dapat posting saat locked | Finance |
| Audit | `AuditLog` | `audit_id` | user_id, outlet_id? | action, entity_name, entity_id, before_json, after_json, reason, created_at | immutable append-only | Platform (P05) |
| Audit | `ActivityLog` | `activity_id` | user_id | event_type, path, ip_hash, user_agent, created_at | append-only | Platform (P05) |
