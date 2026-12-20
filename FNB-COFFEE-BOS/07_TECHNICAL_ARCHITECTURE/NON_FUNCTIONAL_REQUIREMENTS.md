# NON-FUNCTIONAL REQUIREMENTS (NFR)

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 14  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

> Tidak ada angka performa fiktif yang dikunci tanpa dasar pengukuran & persetujuan `[ASUMSI]`.

| ID | Category | Requirement | Measurement | Priority |
|---|---|---|---|---|
| NFR-01 | Performance | Respons POS & pencarian menu cepat pada operasional puncak. | Diukur saat uji beban staging; target final menunggu konfirmasi [ASUMSI]. | P0 |
| NFR-02 | Scalability | Mendukung pertumbuhan dari 1 outlet ke multi-outlet & masa depan multi-tenant. | Uji skenario banyak outlet & query berindeks outlet_id. | P0 |
| NFR-03 | Availability | Layanan inti dapat diakses selama jam operasional outlet. | Target SLA resmi ditetapkan pasca-keputusan hosting [ASUMSI]. | P0 |
| NFR-04 | Reliability | Transaksi penjualan & mutasi stok bersifat atomik (tidak setengah tercatat). | Uji rollback transaksi DB & idempotency. | P0 |
| NFR-05 | Security | Password ter-hash, TLS, RBAC ber-scope, & audit log immutable. | Checklist review keamanan & negative test akses. | P0 |
| NFR-06 | Maintainability | Struktur kode modular, TypeScript ketat, OpenAPI & dokumentasi terjaga. | Lint/typecheck & review PR wajib lulus. | P1 |
| NFR-07 | Usability | POS mudah dipelajari kasir baru; layar back-office efisien di desktop. | Uji usability pada simulasi shift kasir. | P0 |
| NFR-08 | Compatibility | Berjalan baik pada browser modern desktop, tablet POS, & layar mobile. | Uji lintas ukuran layar utama. | P1 |
| NFR-09 | Data Integrity | Saldo stok selalu dapat direkonsiliasi dari Stock Ledger. | Uji rekonsiliasi saldo vs sum ledger = 0 selisih. | P0 |
| NFR-10 | Offline Resilience | POS tetap mencatat transaksi saat internet terputus & sync anti-duplikat. | Uji putus jaringan, refresh, & reconnect sync. | P0 |
