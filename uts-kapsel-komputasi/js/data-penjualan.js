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

const NAMA_PELANGGAN = [ ... ];
const METODE_BAYAR = ["Tunai di kasir", "QRIS"];