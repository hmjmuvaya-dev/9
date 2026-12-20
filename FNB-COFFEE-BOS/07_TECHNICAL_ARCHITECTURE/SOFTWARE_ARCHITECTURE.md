# SOFTWARE ARCHITECTURE

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 10 · DF1-16  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

```mermaid
flowchart TD
    A["Web Back Office"] --> D["Backend API (REST / OpenAPI)"]
    B["POS Application (PWA Offline)"] --> D
    C["Owner Dashboard"] --> D

    D --> E["Business Modules (M01–M26)"]
    E --> F[("PostgreSQL (Source of Truth)")]
    E --> G[("Redis (Cache / Session)")]
    E --> H["Queue System (Async Jobs)"]

    H --> I["Integration Services (P04)"]
    I --> J["Payment Gateway / Eksternal"]

    D --> K["Audit Log (P05)"]
    D --> L["Reporting & BI Layer"]
```

Evaluasi dilakukan berdasarkan: ketersediaan developer, biaya infrastruktur, kemudahan maintenance, keamanan, skalabilitas, kemampuan offline, dan kompleksitas integrasi.
