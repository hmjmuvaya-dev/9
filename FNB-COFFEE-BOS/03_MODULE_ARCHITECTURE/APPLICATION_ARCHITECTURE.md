# APPLICATION ARCHITECTURE

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 6 · DF1-09  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

## 5 Target Aplikasi
1. **Web Back Office** (Owner, Director, Management, Outlet Mgr, Finance, HR, Procurement, Admin)
2. **POS Application** (Cashier, Barista, Supervisor — cepat & offline-first)
3. **Owner Dashboard** (Sales, trend, outlet performance, Tx count, ATV, GP, alert, variance)
4. **Mobile-Responsive Management Application**
5. **Future Customer Application** (Fase lanjut)

## Navigation Architecture
```text
FnB COFFEE BOS
│
├── Dashboard
│
├── Business Management
│   ├── Company
│   ├── Organization
│   └── Outlet
│
├── Sales & POS
│   ├── POS
│   ├── Orders
│   ├── Transactions
│   └── Sales Reports
│
├── Product & Menu
│   ├── Categories
│   ├── Products
│   ├── Variants
│   ├── Modifiers
│   └── Menu
│
├── Recipe & Costing
│   ├── Recipe Master
│   ├── Recipe Version
│   ├── Ingredient
│   └── Product Costing
│
├── Inventory
│   ├── Stock
│   ├── Stock Movement
│   ├── Stock Count
│   └── Waste
│
├── Procurement (Fase 3)
├── Production (Fase 4)
├── Human Resources (Fase 3–4)
├── Finance (Export F2 / Full F4)
├── CRM & Loyalty (Fase 4)
├── Marketing (Fase 4)
├── Business Intelligence
├── Audit & Control
│
└── System Administration
    ├── Users
    ├── Roles
    ├── Permissions
    ├── Workflow
    ├── Notifications
    ├── Audit Logs
    └── Settings
```
