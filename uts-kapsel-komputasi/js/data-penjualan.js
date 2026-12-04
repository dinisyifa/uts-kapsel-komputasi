// Pengacak dengan seed: hasilnya kelihatan acak,
// tapi urutannya selalu sama setiap halaman dibuka
let seed = 2026;

function acak() {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;   // hasilnya angka 0 sampai < 1, sama seperti Math.random()
}

// Bilangan bulat acak dari min sampai max
function acakAntara(min, max) {
    return Math.floor(acak() * (max - min + 1)) + min;
}

const NAMA_PELANGGAN = ["Rina", "Budi", "Sari", "Dimas", "Nadia", "Kevin", "Putri", "Yoga", "Maya", "Fajar"];
const METODE_BAYAR = ["Tunai di kasir", "QRIS"];

function buatDataSimulasi() {
    const hasil = [];
    const hariIni = new Date();

    // Loop 1: dari 60 hari lalu sampai kemarin
    for (let h = 60; h >= 1; h--) {
        const jumlahPesanan = acakAntara(5, 15);

        // Loop 2: bikin beberapa pesanan di hari itu
        for (let p = 0; p < jumlahPesanan; p++) {

            // Tentukan tanggal & jam pesanan (jam buka 08.00–20.59)
            const waktu = new Date(hariIni);
            waktu.setDate(hariIni.getDate() - h);
            waktu.setHours(acakAntara(8, 20), acakAntara(0, 59), 0, 0);

            // Isi pesanan: 1–3 menu acak, masing-masing 1–2 porsi
            const items = [];
            const jumlahMenu = acakAntara(1, 3);
            for (let m = 0; m < jumlahMenu; m++) {
                const food = foods[acakAntara(0, foods.length - 1)];
                items.push({ id: food.id, qty: acakAntara(1, 2), harga: food.harga });
            }

            // Hitung total: jumlah (harga × qty) semua item
            let total = 0;
            items.forEach((item) => {
                total = total + item.harga * item.qty;
            });

            // Susun pesanan dengan format yang SAMA dengan checkout
            hasil.push({
                nomor: waktu.getTime() + p,
                waktu: waktu.toISOString(),
                nama: NAMA_PELANGGAN[acakAntara(0, NAMA_PELANGGAN.length - 1)],
                meja: String(acakAntara(1, 20)),
                bayar: METODE_BAYAR[acakAntara(0, METODE_BAYAR.length - 1)],
                catatan: "",
                items: items,
                total: total,
                sumber: "simulasi",
            });
        }
    }
    return hasil;
}

const DATA_SIMULASI = buatDataSimulasi();

// Pesanan asli dari checkout (format lama tanpa nomor dilewati)
function ambilPesananAsli() {
    const dataTersimpan = localStorage.getItem("spicesip-riwayat");
    let riwayat = [];
    if (dataTersimpan) {
        riwayat = JSON.parse(dataTersimpan);
    }
    return riwayat.filter((pesanan) => pesanan.nomor);
}

// Semua pesanan (simulasi + asli) dalam "hari" terakhir, termasuk hari ini
function ambilPesanan(hari) {
    const semua = DATA_SIMULASI.concat(ambilPesananAsli());

    // Batas awal: jam 00.00, (hari - 1) hari yang lalu
    const batas = new Date();
    batas.setHours(0, 0, 0, 0);
    batas.setDate(batas.getDate() - (hari - 1));

    const hasil = semua.filter((pesanan) => new Date(pesanan.waktu) >= batas);

    // Urutkan dari yang paling lama ke yang paling baru
    hasil.sort((a, b) => new Date(a.waktu) - new Date(b.waktu));
    return hasil;
}