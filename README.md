# BrewStock — Coffee Shop Management System

Sistem manajemen lengkap untuk kedai kopi: Inventori, Kasir (POS), Shift Karyawan, dan Laporan.
Dibangun dengan **Next.js 16**, **TypeScript**, **Tailwind CSS v4**, **sql.js (SQLite)**.

---

## Cara Menjalankan

```bash
# 1. Install dependencies
npm install

# 2. Jalankan development server
npm run dev

# 3. Buka browser
open http://localhost:3000
```

Database SQLite (`brewstock.db`) dibuat otomatis saat pertama kali dijalankan, lengkap dengan data sample.

---

## Fitur Lengkap

### Dashboard
- KPI: Total Item, Nilai Inventori, Stok Rendah, Segera Kadaluarsa
- Grafik transaksi stok 6 hari terakhir
- Donut chart stok per kategori
- Daftar stok menipis + feed transaksi terbaru

### Inventori
- CRUD lengkap item inventori
- Filter kategori, status stok, pencarian
- Progress bar stok + border warna status
- Stok In / Keluar langsung dari tabel
- Tracking kadaluarsa dengan peringatan

### Transaksi
- Log setiap pergerakan stok masuk/keluar
- Filter tipe + pencarian, ringkasan nilai

### Supplier
- CRUD data supplier lengkap dengan kontak

### Kategori
- Buat kategori dengan emoji dan warna custom
- Proteksi hapus jika masih digunakan item

### Karyawan (SDM)
- CRUD karyawan: nama, role, PIN, upah/jam, status

### Shift
- Jadwal shift per tanggal (Pagi/Siang/Malam/Full)
- Clock In & Clock Out (jam otomatis)
- Kalkulasi jam kerja & estimasi upah harian
- Tandai absen, navigasi antar tanggal

### Kasir / POS
- Grid menu dengan filter kategori + pencarian
- Keranjang + qty +/-, diskon manual, pajak 10%
- 3 metode bayar: Tunai, Kartu, QRIS
- Kalkulasi kembalian + tombol nominal cepat
- Modal sukses pembayaran + riwayat transaksi

### Laporan
- Grafik nilai inventori per kategori
- Donut chart kondisi stok (Aman/Menipis/Kritis)
- Tabel defisit stok + estimasi biaya restock
- Daftar item yang akan kadaluarsa

---

## Struktur Database (SQLite)

| Tabel         | Deskripsi                        |
|---------------|----------------------------------|
| categories    | Kategori inventori               |
| suppliers     | Data supplier                    |
| inventory     | Item inventori                   |
| transactions  | Log stok masuk/keluar            |
| employees     | Data karyawan                    |
| shifts        | Jadwal dan absensi shift         |
| menu_items    | Menu untuk POS                   |
| orders        | Pesanan dari kasir               |
| order_items   | Detail item per pesanan          |

---

## Tech Stack

- Next.js 16 (App Router + API Routes)
- TypeScript
- Tailwind CSS v4
- sql.js (Pure JavaScript SQLite)
- Chart.js
- Lucide React
# cashiercoffeeshop
