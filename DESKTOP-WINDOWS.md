# Panduan Aplikasi Desktop Windows (Electron) — FnB Coffee BOS

Aplikasi **FnB Coffee BOS** telah dilengkapi konfigurasi penuh untuk dikemas menjadi aplikasi desktop Windows (`.exe` installer **NSIS** dan versi **Portable**).

## Isi Konfigurasi Desktop
- `electron/main.cjs` — Proses utama Electron (otomatis menjalankan server backend lokal di `127.0.0.1`, menunggu `/api/health`, menu aplikasi Bahasa Indonesia, kunci single-instance, penghentian server bersih saat keluar).
- `electron/preload.cjs` — Jembatan aman minimal (`window.desktopAPI`) untuk cetak halaman/struk dan info aplikasi.
- `electron-builder.json` — Konfigurasi pembuatan installer `.exe` (NSIS dengan shortcut Desktop & Start Menu) dan `.exe` Portable (x64).
- `.github/workflows/build-windows.yml` — Workflow otomatis GitHub Actions (`windows-latest`) untuk membangun `.exe` tanpa perlu PC Windows.

---

## Opsi 1: Build `.exe` Secara Lokal di PC Windows
1. Pastikan **Node.js 20+** sudah terpasang di Windows.
2. Buka terminal di folder proyek, lalu jalankan:
   ```powershell
   npm install
   npm install --no-save electron electron-builder
   npm run desktop:dist:win
   ```
3. Hasil installer & portable `.exe` tersedia di folder `release/`:
   - `FnB Coffee BOS-*-x64-Setup.exe` (Installer Windows lengkap)
   - `FnB Coffee BOS-*-x64-Portable.exe` (Langsung jalan tanpa instalasi)

### Uji Coba Cepat di Windows (Tanpa Packaging)
```powershell
npm run desktop:build
npm run electron:dev
```

---

## Opsi 2: Build Otomatis via GitHub Actions (Tanpa PC Windows)
1. Push repositori ini ke GitHub.
2. Buka tab **Actions** → pilih workflow **Build Windows Desktop (.exe)** → klik **Run workflow** (atau buat git tag seperti `v1.0.0`).
3. Setelah selesai, unduh artefak **`FnB-Coffee-BOS-Windows`** berisi installer `.exe` dan versi portable `.exe`.

---

## Konfigurasi Database & Keamanan (`.env`)
File rahasia `.env` **tidak pernah** dimasukkan ke dalam installer `.exe`.
Buat file `.env` di salah satu lokasi berikut pada komputer kasir/Windows:
1. **Disarankan**: `%APPDATA%\FnB Coffee BOS\.env`  
   *(Bisa dibuka langsung dari menu aplikasi: **Berkas → Buka Folder Konfigurasi (.env)**)*
2. **Alternatif (mode portable)**: di folder yang sama dengan file `.exe`.

Isi minimum `.env`:
```env
SQL_HOST=IP_ATAU_HOST_POSTGRESQL
SQL_DB_NAME=NAMA_DATABASE
SQL_USER=USER_DATABASE
SQL_PASSWORD=PASSWORD_DATABASE

# Opsional: aktifkan jika ingin layar kode akses pemilik sebelum masuk
# OWNER_ACCESS_CODE=KODE_RAHASIA_ANDA

# Opsional: hanya jika menggunakan fitur AI Gemini di server
# GEMINI_API_KEY=API_KEY_ANDA
```

> Catatan: Pastikan alamat IP PC Windows diizinkan mengakses server PostgreSQL/Cloud SQL Anda.

---

## Mengganti Ikon Aplikasi
Taruh file ikon Windows Anda di `electron/icon.ico` (disarankan ukuran multi-resolusi 16×16 hingga 256×256 px). Electron dan `electron-builder` akan otomatis memakainya saat build `.exe` berikutnya.

## Fitur Cetak Struk / Halaman
Gunakan pintasan **`Ctrl+P`** atau menu **Berkas → Cetak Halaman / Struk** untuk mencetak langsung ke printer Windows (termasuk printer thermal kasir yang sudah terdaftar sebagai printer sistem).

## Perlindungan Keamanan Desktop
- Renderer berjalan dalam mode **sandbox** penuh (`nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`).
- Navigasi luar aplikasi diblokir di jendela desktop; tautan `http/https` eksternal dibuka di browser sistem.
- Server backend internal hanya mengikat ke loopback lokal (`127.0.0.1`) pada port acak yang tersedia.
- Izin perangkat sensitif (kamera, mikrofon, geolokasi) ditolak secara default.
