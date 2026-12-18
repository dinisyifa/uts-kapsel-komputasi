# Referensi Data Spice & Sip

Nilai gizi di Spice & Sip adalah **estimasi untuk keperluan simulasi**, bukan saran gizi atau nilai yang terjamin akurat 100%.

## Makanan (menu id 1–10)

Nilai gizi tiap makanan dihitung dari komposisi bahan penyusunnya per porsi.

- Dataset komposisi bahan makanan (Mendeley Data): https://data.mendeley.com/datasets/8b4ztns76h/2

## Minuman (menu id 11–20)

Nilai gizi minuman diambil dari data nutrisi minuman Starbucks ukuran **Tall** (kalori, protein, lemak, karbohidrat), dataset Kaggle `sbux_nutrition.csv`.

## REST API (dashboard pemilik)

- Wikimedia Pageviews API, jumlah kunjungan artikel Wikipedia bahasa Indonesia per hari untuk tren menu: https://wikimedia.org/api/rest_v1/
- Nager.Date API, hari libur nasional Indonesia: https://date.nager.at/
- Penjelasan endpoint, parameter, dan contoh respons ada di bagian **Dokumentasi API** pada README.

## Library

- Chart.js 4.4.1 (CDN jsDelivr) untuk seluruh grafik dashboard: https://www.chartjs.org/

## Data simulasi (bukan data asli)

- Data penjualan 60 hari terakhir di `js/data-penjualan.js` dibuat dengan pengacak ber-seed, hanya untuk keperluan demo.
- Stok awal bahan, batas minimum, dan takaran resep per porsi di `data/stok-bahan.json` adalah estimasi tim, bukan data dapur sungguhan.

## Font

- Playfair Display dan Plus Jakarta Sans, Google Fonts (lisensi SIL Open Font License).

## Materi kuliah

- Owen, G. (2022). *Learn to Code: Learn HTML, CSS & JavaScript & build a website, app and game.*
- Slide dan contoh kode Kapita Selekta Komputasi minggu 1–4 (aplikasi kuis *Question Time*).
- Materi UAS Kapita Selekta Komputasi: mengambil data dari REST API dengan `fetch` (method GET) dan visualisasi dengan Chart.js.