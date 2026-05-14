# Jadwal Sholat

Aplikasi web jadwal waktu sholat berbasis lokasi pengguna, menggunakan data resmi Kementerian Agama RI. Dibangun dengan Next.js 16 dan Ant Design v6.

## Fitur

- **Deteksi lokasi otomatis** — menggunakan Geolocation API browser untuk mendapatkan koordinat pengguna
- **Data Kemenag RI** — jadwal sholat dari API AlAdhan dengan metode perhitungan Kemenag (method 20)
- **5 waktu sholat** — Subuh, Dzuhur, Ashar, Maghrib, Isya beserta penanda waktu sholat saat ini
- **Jam digital live** — jam berjalan real-time di header
- **Cache tahunan** — data 365 hari disimpan di localStorage, hanya fetch ulang setahun sekali
- **Dark / Light mode** — toggle tema dengan persistensi ke localStorage, fallback ke preferensi sistem
- **Notifikasi sholat** — jadwalkan notifikasi browser untuk semua waktu sholat yang tersisa hari ini (tab harus tetap terbuka)
- **PWA (Progressive Web App)** — bisa di-install di HP atau desktop, asset di-cache untuk akses cepat

## Tech Stack

| Teknologi | Versi | Keterangan |
|---|---|---|
| Next.js | 16.2.6 | App Router, webpack mode |
| React | 19.2.4 | — |
| TypeScript | 5 | — |
| Ant Design | 6.3.7 | UI components |
| Tailwind CSS | 4 | Utility classes |
| @ducanh2912/next-pwa | 10.x | Service worker & PWA |

## API yang Digunakan

- **AlAdhan** — `https://api.aladhan.com/v1/calendar/{year}` — kalender sholat tahunan
- **Nominatim (OpenStreetMap)** — `https://nominatim.openstreetmap.org/reverse` — nama kota dari koordinat

## Menjalankan Aplikasi

### Development

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

> Catatan: PWA (service worker) dinonaktifkan di mode development.

### Production

```bash
npm run build
npm start
```

Build menggunakan webpack (bukan Turbopack) karena kompatibilitas dengan next-pwa.

## Changelog

### v1.0.0 — 14 Mei 2026

Rilis pertama.

- Halaman utama dengan 5 kartu waktu sholat berdasarkan lokasi GPS
- Jam digital live update setiap detik
- Data dari API Kementerian Agama RI via AlAdhan (method 20)
- Cache localStorage per tahun — fetch ulang hanya jika data tidak ada atau expired
- Nama kota dari reverse geocoding Nominatim (bahasa Indonesia)
- Penanda "Sekarang" pada waktu sholat aktif
- Dark mode dan Light mode dengan toggle FloatButton
- Tema tersimpan di localStorage, fallback ke `prefers-color-scheme`
- Header gradien hijau (light) dan gelap (dark) dengan aksen emas `#c9a84c`
- Tombol refresh untuk memaksa fetch ulang data
- Notifikasi browser untuk waktu sholat hari ini (dijadwalkan via `setTimeout`)
- PWA support: `manifest.json`, service worker, ikon 192×192 dan 512×512
- Bisa di-install ke homescreen HP (Android/iOS) atau desktop Chrome
