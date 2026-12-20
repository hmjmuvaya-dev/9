# TECHNOLOGY STACK RECOMMENDATION

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** DF1-17  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

> Seluruh pilihan di bawah merupakan **rekomendasi teknis awal**, bukan keputusan final mengikat tanpa evaluasi tim.

| Layer | Rekomendasi | Evaluasi | Status |
|---|---|---|---|
| Frontend Web | TypeScript + React (Responsive UI) | Cocok untuk Back Office & Dashboard; mudah cari talenta lokal. | [REKOMENDASI TEKNIS] |
| Backend API | TypeScript + Node.js (NestJS / alternatif setara) | Berbagi bahasa dengan frontend sehingga produktivitas tim lebih efisien. | [REKOMENDASI TEKNIS] |
| Database Utama | PostgreSQL | Wajib validasi kapasitas tim & biaya managed hosting. | [REKOMENDASI TEKNIS] |
| Cache & Session | Redis | Tambahkan saat trafik atau kebutuhan session terpusat menuntut. | [REKOMENDASI TEKNIS] |
| Queue / Async | Redis-based Queue (BullMQ) atau RabbitMQ | Mulai dengan queue ringan untuk menekan overhead operasional. | [REKOMENDASI TEKNIS] |
| API & Docs | REST API + OpenAPI Specification | Kontrak divalidasi otomatis & berversi (/api/v1/*). | [REKOMENDASI TEKNIS] |
| Auth & Security | OIDC / OAuth 2.0 + MFA opsional role berisiko tinggi | Kombinasikan RBAC + scope outlet (+ ABAC kasus khusus). | [REKOMENDASI TEKNIS] |
| POS Offline | PWA + IndexedDB (atau SQLite lokal bila native/desktop) | Uji konsistensi sync & konflik sebelum rollout outlet. | [KONFIRMASI] |
| Object Storage | S3-compatible Object Storage | Akses file via signed URL terbatas waktu. | [REKOMENDASI TEKNIS] |
