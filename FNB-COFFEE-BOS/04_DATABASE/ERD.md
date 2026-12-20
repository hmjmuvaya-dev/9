# ENTITY RELATIONSHIP DIAGRAM (ERD)

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** DF1-11  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

```mermaid
erDiagram
    COMPANY ||--o{ OUTLET : owns
    OUTLET ||--o{ CASHIER_SHIFT : operates
    USER ||--o{ USER_ROLE : assigned
    ROLE ||--o{ USER_ROLE : granted
    ROLE ||--o{ ROLE_PERMISSION : contains
    PERMISSION ||--o{ ROLE_PERMISSION : mapped

    PRODUCT_CATEGORY ||--o{ PRODUCT : classifies
    PRODUCT ||--o{ PRODUCT_VARIANT : has
    PRODUCT ||--o{ RECIPE : linked
    RECIPE ||--o{ RECIPE_VERSION : versioned
    RECIPE_VERSION ||--o{ RECIPE_INGREDIENT : uses
    INGREDIENT ||--o{ RECIPE_INGREDIENT : required

    CASHIER_SHIFT ||--o{ ORDER : records
    ORDER ||--|{ ORDER_ITEM : includes
    ORDER ||--o{ PAYMENT : settled_by
    OUTLET ||--o{ DAILY_CLOSING : closes

    INGREDIENT ||--o{ STOCK_LEDGER : tracks
    OUTLET ||--o{ STOCK_LEDGER : scopes
    STOCK_LEDGER ||--o{ STOCK_BALANCE : summarizes
    OUTLET ||--o{ WASTE_RECORD : logs
```
