# WORKFLOW ARCHITECTURE

**Produk:** FnB Coffee BOS — System Foundation & Product Design  
**Tahapan:** Fase 1 dari 5 Fase Implementasi  
**Status:** `PENDING APPROVAL`  
**Sumber Utama:** FnB Coffee BOS — Comprehensive Business Management System Blueprint v1.0  
**Referensi:** Chapter 9 · DF1-14  
**Mata Uang / Bahasa:** Indonesian Rupiah (IDR) / Bahasa Indonesia

---

```mermaid
flowchart LR
    subgraph W1["Refund Approval"]
      R1["Cashier: Refund Request"] --> R2["Outlet Manager Approval"]
      R2 --> R3["Transaction Reversal"]
      R3 --> R4["Audit Log (P05)"]
    end
    subgraph W2["Stock Adjustment"]
      S1["Warehouse: Adjustment Req"] --> S2["Manager Approval"]
      S2 --> S3["Stock Ledger Update"]
      S3 --> S4["Audit Log (P05)"]
    end
    subgraph W3["Price Change"]
      P1["Product Mgr: Price Req"] --> P2["Authorized Approval"]
      P2 --> P3["New Price Version"]
      P3 --> P4["Audit Log (P05)"]
    end
```

### WF-01 — Refund Approval
- **Trigger:** Permintaan refund transaksi selesai
- **Initiator → Approver:** Cashier → Outlet Manager / Owner (1–2 level [ASUMSI])
- **Kondisi:** Nominal/alasan di atas ambang konfigurasi
- **Penolakan:** Kembali ke kasir + alasan wajib; transaksi tetap utuh
- **Eskalasi:** Naik ke Area Mgr/Owner bila melewati SLA
- **SLA:** [ASUMSI] ditetapkan manajemen
- **Rule Terkait:** BR-POS-03

### WF-02 — Stock Adjustment Approval
- **Trigger:** Selisih stock count / penyesuaian manual
- **Initiator → Approver:** Warehouse Staff → Outlet Manager / Finance (1–2 level [ASUMSI])
- **Kondisi:** Nilai selisih melampaui batas toleransi
- **Penolakan:** Wajib hitung ulang & catatan klarifikasi
- **Eskalasi:** Eskalasi ke Auditor/Owner untuk selisih berulang
- **SLA:** [ASUMSI] 1 hari kerja
- **Rule Terkait:** BR-INV-02

### WF-03 — Product Price Change
- **Trigger:** Pengajuan perubahan harga jual menu
- **Initiator → Approver:** Product Manager → Director / Owner (1 level)
- **Kondisi:** Seluruh perubahan harga aktif
- **Penolakan:** Harga lama tetap berlaku; status Draft
- **Eskalasi:** Notifikasi Finance untuk evaluasi margin
- **SLA:** [ASUMSI] sebelum tanggal efektif
- **Rule Terkait:** BR-PRC-01

### WF-04 — Daily Closing Verification
- **Trigger:** Kasir & manager menutup operasional hari itu
- **Initiator → Approver:** Outlet Manager → Finance / Area Manager (1 level (jika variance))
- **Kondisi:** Cash variance != 0
- **Penolakan:** Wajib lampirkan bukti hitung ulang & berita acara
- **Eskalasi:** Alert Owner jika variance melewati ambang
- **SLA:** H+1 pagi [ASUMSI]
- **Rule Terkait:** BR-CLS-01
