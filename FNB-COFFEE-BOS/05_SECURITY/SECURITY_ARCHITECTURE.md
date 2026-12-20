# SECURITY ARCHITECTURE

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 11 · DF1-19  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

- **1. Authentication:** Token berbasis OIDC/JWT pendek + refresh rotasi aman.
- **2. Authorization:** RBAC dengan outlet scope; validasi di server pada setiap endpoint.
- **3. Password Security:** Hash kuat (Argon2/bcrypt), dilarang keras plaintext.
- **4. Session Management:** Timeout idle, cabut sesi saat logout/reset akses.
- **5. Access Control:** Least privilege & larangan akun bersama (shared account).
- **6. Data Encryption:** TLS in-transit & enkripsi at-rest untuk DB serta backup.
- **7. API Security:** Validasi skema, CORS ketat, proteksi injeksi SQL/XSS/CSRF.
- **8. Audit Logging:** Log immutable transaksi finansial, refund, void & perubahan master.
- **9. Backup:** Backup otomatis terjadwal terenkripsi.
- **10. Recovery:** Prosedur restore teruji berkala untuk membuktikan keterpulihan.
- **11. Rate Limiting:** Pembatasan request pada login, API publik & ekspor berat.
- **12. Input Validation:** Sanitasi tipe, rentang angka, dan format pada client & server.
- **13. Data Isolation:** Filter outlet_id/company_id otomatis mencegah akses lintas cabang.
- **14. Security Monitoring:** Alert anomali gagal login, lonjakan refund, & perubahan role.
