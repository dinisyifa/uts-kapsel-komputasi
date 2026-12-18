# Spice & Sip

Website menu kafe sehat yang menampilkan informasi gizi setiap menu dan menghitung total harga serta total gizi pesanan.
Proyek UTS dan UAS mata kuliah Kapita Selekta Komputasi, Program Studi Matematika UNPAR. Pada UAS ditambahkan halaman pemilik (dashboard) yang memakai data dari REST API dan Chart.js.

## Fitur

- **Home**: pengenalan Spice & Sip, promo dengan countdown, keunggulan, dan cara pesan.
- **Menu**: daftar makanan dan minuman lengkap dengan kalori, protein, lemak, karbohidrat, dan bahan; filter kategori dan pencarian. Setiap menu menampilkan status persediaan (tersedia, terbatas, habis) berdasarkan stok bahan.
- **Keranjang**: tambah/kurangi/hapus item, total harga, ringkasan gizi pesanan, dan form pemesanan. Jumlah pesanan dibatasi sisa stok bahan dan dicek ulang saat checkout.
- **Dashboard pemilik** (perlu login): ringkasan penjualan, grafik omzet harian + rata-rata 7 hari, tren menu dari Wikipedia, hari libur nasional, stok bahan + restok, dan tabel pesanan terbaru.
- Isi keranjang, riwayat pesanan, dan restok tersimpan di `localStorage`.

Batasan: website ini simulasi front-end. Login hanya simulasi di browser (username `spice`, password `sip`), data penjualan sebagian simulasi, dan tidak ada server atau pembayaran sungguhan.

## Teknologi

- HTML untuk struktur halaman
- CSS untuk tampilan (satu file `css/style.css`)
- JavaScript untuk interaksi dan perhitungan
- Data menu dan bahan disimpan sebagai variabel JavaScript di folder `data/` (pola `questions.json` dari materi kuliah)
- Chart.js (CDN jsDelivr) untuk semua grafik
- REST API publik (Wikimedia Pageviews dan Nager.Date) yang diambil dengan `fetch()`

## Struktur folder

```
uts-kapsel-komputasi/
├── index.html              Home
├── menu.html               Halaman menu
├── cart.html               Halaman keranjang
├── login.html              Login pemilik
├── dashboard.html          Dashboard pemilik
├── css/style.css           Seluruh tampilan
├── js/menu.js              Menampilkan menu, filter, pencarian
├── js/cart.js              Keranjang dan form pemesanan
├── js/nutrition.js         Perhitungan gizi
├── js/navigation.js        Navbar bersama (termasuk menu HP)
├── js/auth.js              Login dan logout pemilik
├── js/data-penjualan.js    Data simulasi penjualan + ambilPesanan()
├── js/dashboard.js         Ringkasan, grafik omzet, tren (API), hari libur (API)
├── js/stok-bahan.js        Manajemen stok bahan
├── data/food.json          Data menu
├── data/ingredients.json   Data bahan tiap menu
└── data/stok-bahan.json    Stok awal dan resep per porsi
```

## Cara menjalankan

1. Unduh atau clone repository ini.
2. Buka folder `uts-kapsel-komputasi`.
3. Buka `index.html` dengan VS Code Live Server (disarankan) atau klik dua kali. Dashboard butuh koneksi internet untuk Chart.js dan data API.

## Anggota dan pembagian tugas

### UTS — website pelanggan

| Nama | Bagian |
|---|---|
| Ressy | `js/menu.js`, CSS menu |
| Agatha | `js/cart.js`, CSS keranjang |
| Dini | `js/nutrition.js`, CSS nutrisi |
| Lulu | `menu.html`, `cart.html` |
| Astrid | `index.html`, CSS global dan responsif, README, references |

Semua anggota ikut mengisi dan mengecek data menu.

### UAS — area pemilik (dashboard, REST API, Chart.js)

| Nama | Bagian |
|---|---|
| Agatha | Format pesanan saat checkout, data simulasi penjualan dan `ambilPesanan()` (`js/data-penjualan.js`), grafik omzet (rata-rata 7 hari, perbandingan periode, hari tertinggi), penggabungan branch ke `main`, dokumentasi API di README |
| Ressy | Versi awal dashboard, manajemen stok bahan (`js/stok-bahan.js`, `data/stok-bahan.json`, CSS stok) |
| Dini | Navbar bersama dan menu hamburger (`js/navigation.js`), login pemilik dan pembatasan akses (`login.html`, `js/auth.js`) |
| Lulu | Tren menu dari Wikimedia Pageviews API dan hari libur dari Nager.Date API, status persediaan di halaman menu dan batas stok di keranjang, navbar sesuai status login, penataan ulang dashboard |
| Astrid | Pengujian fitur secara keseluruhan |

Sumber data gizi: lihat [references.md](references.md).

## Dokumentasi API

Dashboard pemilik mengambil data asli dari dua REST API publik. Keduanya gratis, tidak butuh API key, dan hanya memakai method **GET**. Pemanggilan API ada di `js/dashboard.js` dan memakai `fetch()` + `async/await`.

### 1. Wikimedia Pageviews API — tren menu

Dipakai untuk mengukur minat masyarakat terhadap menu kami, berdasarkan jumlah orang yang membuka artikel Wikipedia bahasa Indonesia tentang menu tersebut.

| | |
|---|---|
| Endpoint | `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/{project}/{access}/{agent}/{artikel}/{granularity}/{mulai}/{akhir}` |
| Method | GET |
| Parameter yang dipakai | `project` = `id.wikipedia`, `access` = `all-access`, `agent` = `user`, `granularity` = `daily`, `mulai`/`akhir` = tanggal format `YYYYMMDD` (30 hari, berakhir 2 hari sebelum hari ini) |
| Artikel | Garang_asem, Balado, Gulai, Pindang, Kapucino, Latte, Teh_hitam, Matcha, Cokelat_panas (pemetaan menu → artikel ada di `PETA_WIKI`) |

Contoh request:

```
GET https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/id.wikipedia/all-access/user/Matcha/daily/20261113/20261212
```

Potongan respons:
```json
{
  "items": [
    { "project": "id.wikipedia", "article": "Matcha", "granularity": "daily", "timestamp": "2026111300", "access": "all-access", "agent": "user", "views": 1 },
    { "project": "id.wikipedia", "article": "Matcha", "granularity": "daily", "timestamp": "2026111400", "access": "all-access", "agent": "user", "views": 1 }
  ]
}
```

Data yang dipakai: `timestamp` dan `views` per hari → line chart **Tren Menu** (makanan & minuman), menu dengan views tertinggi 7 hari terakhir, persentase perubahan dibanding 7 hari sebelumnya, dan saran paket promo.

Catatan:
- Data Wikipedia tertunda ±2 hari, jadi chart berakhir 2 hari sebelum hari ini.
- Satu request per menu (9 request), dijalankan bersamaan dengan `Promise.all`.
- Jika satu artikel gagal dimuat (`response.ok` bernilai false), menu itu dilewati. Jika semua gagal, dashboard menampilkan pesan "Data gagal dimuat".
- Views Wikipedia adalah gambaran minat umum, bukan data penjualan kafe.
- Respons API bisa melewatkan hari tertentu (contoh: 21 Nov tidak ada untuk artikel Matcha). Hari yang tidak ada dianggap 0 views (`petaViews[t.timestamp] || 0`).

### 2. Nager.Date API — hari libur nasional
Dipakai untuk menampilkan hari libur nasional Indonesia berikutnya, supaya pemilik bisa menyiapkan promo.

| | |
|---|---|
| Endpoint | `https://date.nager.at/api/v3/NextPublicHolidays/{kodeNegara}` |
| Method | GET |
| Parameter | `kodeNegara` = `ID` (Indonesia) |

Contoh request:

```
GET https://date.nager.at/api/v3/NextPublicHolidays/ID
```

Potongan respons:

```json
[
  { "date": "2026-12-25", "localName": "Hari Raya Natal", "name": "Christmas Day", "countryCode": "ID" }
]
```

Data yang dipakai: elemen pertama (`date`, `localName`) → kartu **Libur nasional berikutnya** (tanggal + sisa hari) dan teks saran promo di bagian Tren Menu.

Catatan:
- Jika request gagal, kartu menampilkan "Data libur gagal dimuat" dan tren menu tetap ditampilkan tanpa info libur.

### Data yang bukan dari API

- **Penjualan**: data simulasi 60 hari (`js/data-penjualan.js`) + pesanan asli dari checkout (localStorage `spicesip-riwayat`).
- **Stok bahan**: stok awal & resep di `data/stok-bahan.json`, restok di localStorage `spicesip-restok-bahan`.