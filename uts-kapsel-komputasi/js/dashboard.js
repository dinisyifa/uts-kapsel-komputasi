let hariDipilih = 7;     // filter aktif: 7, 30, atau 60 hari
let chartOmzet = null;   // disimpan supaya chart lama bisa dihapus sebelum digambar ulang
let chartCuaca = null;


/* ---------- 1. DATA PENJUALAN ---------- */

// Kartu angka: omzet, jumlah pesanan, rata-rata, menu terlaris
function tampilkanRingkasan(pesanan) {
    let omzet = 0;
    pesanan.forEach((p) => {
        omzet = omzet + p.total;
    });

    const jumlah = pesanan.length;
    let rata = 0;
    if (jumlah > 0) {
        rata = Math.round(omzet / jumlah);
    }

    // Hitung total porsi tiap menu: { idMenu: jumlahPorsi }
    const porsi = {};
    pesanan.forEach((p) => {
        p.items.forEach((item) => {
            if (porsi[item.id]) {
                porsi[item.id] = porsi[item.id] + item.qty;
            } else {
                porsi[item.id] = item.qty;
            }
        });
    });

    // Cari menu dengan porsi terbanyak (for...in untuk object)
    let idTerlaris = null;
    let porsiTerbanyak = 0;
    for (const id in porsi) {
        if (porsi[id] > porsiTerbanyak) {
            porsiTerbanyak = porsi[id];
            idTerlaris = Number(id);
        }
    }
    const menuTerlaris = foods.find((f) => f.id === idTerlaris);

    document.getElementById("kartu-omzet").innerHTML = formatRupiah(omzet);
    document.getElementById("kartu-jumlah").innerHTML = jumlah;
    document.getElementById("kartu-rata").innerHTML = "rata-rata " + formatRupiah(rata) + " / pesanan";
    if (menuTerlaris) {
        document.getElementById("kartu-terlaris").innerHTML = menuTerlaris.nama;
    }
}

// Grafik garis omzet per hari
function tampilkanOmzet(pesanan) {
    // Siapkan semua tanggal dalam rentang, mulai dari 0 (supaya hari tanpa pesanan tetap muncul)
    const omzetPerTanggal = {};
    for (let i = hariDipilih - 1; i >= 0; i--) {
        const tanggal = new Date();
        tanggal.setDate(tanggal.getDate() - i);
        const label = tanggal.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
        omzetPerTanggal[label] = 0;
    }

    // Jumlahkan total pesanan ke tanggalnya masing-masing (jam WIB lewat new Date)
    pesanan.forEach((p) => {
        const label = new Date(p.waktu).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
        if (label in omzetPerTanggal) {
            omzetPerTanggal[label] = omzetPerTanggal[label] + p.total;
        }
    });

    if (chartOmzet) {
        chartOmzet.destroy();
    }
    chartOmzet = new Chart(document.getElementById("chart-omzet"), {
        type: "line",
        data: {
            labels: Object.keys(omzetPerTanggal),
            datasets: [{
                label: "Omzet (Rp)",
                data: Object.values(omzetPerTanggal),
                borderColor: "#3e5a43",
                backgroundColor: "rgba(145, 168, 143, 0.25)",
                fill: true,
                tension: 0.3,
            }],
        },
        options: {
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { callback: (nilai) => formatRupiah(nilai) },
                },
            },
        },
    });
}

// Tabel 10 pesanan terbaru, pesanan dari checkout diberi warna
function tampilkanTabel(pesanan) {
    const terbaru = pesanan.slice(-10).reverse();   // ambil 10 terakhir, yang paling baru di atas

    const baris = [];
    terbaru.forEach((p) => {
        const waktu = new Date(p.waktu).toLocaleString("id-ID", {
            day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
        });
        const namaItem = p.items.map((item) => {
            const food = foods.find((f) => f.id === item.id);
            return item.qty + "× " + (food ? food.nama : "?");
        });

        let kelas = "";
        if (p.sumber === "checkout") {
            kelas = "baris-checkout";
        }

        baris.push(
            `<tr class="${kelas}">
                <td>${waktu}</td>
                <td>${p.nama}</td>
                <td>${p.meja}</td>
                <td>${namaItem.join(", ")}</td>
                <td>${formatRupiah(p.total)}</td>
                <td>${p.bayar}</td>
            </tr>`
        );
    });
    document.getElementById("tabel-pesanan").innerHTML = baris.join("");
}

// Ambil data sesuai filter, lalu gambar ulang semua bagian penjualan
function tampilkanPenjualan() {
    const pesanan = ambilPesanan(hariDipilih);
    tampilkanRingkasan(pesanan);
    tampilkanOmzet(pesanan);
    tampilkanTabel(pesanan);
}

// Tombol filter 7 / 30 / 60 hari
const tombolFilter = document.querySelectorAll(".filter-btn");
tombolFilter.forEach((tombol) => {
    tombol.addEventListener("click", () => {
        hariDipilih = Number(tombol.dataset.hari);

        tombolFilter.forEach((t) => t.classList.remove("active"));
        tombol.classList.add("active");

        tampilkanPenjualan();
    });
});


/* ---------- 2. CUACA (REST API Open-Meteo, method GET) ---------- */

const URL_CUACA =
    "https://api.open-meteo.com/v1/forecast" +
    "?latitude=-6.87&longitude=107.60" +                      // Bandung
    "&current=temperature_2m,weather_code" +                  // cuaca sekarang
    "&hourly=temperature_2m,precipitation_probability" +      // per jam
    "&timezone=Asia%2FJakarta&forecast_days=1";

// Arti kode cuaca dari Open-Meteo (WMO weather code)
function teksCuaca(kode) {
    if (kode === 0) return "Cerah";
    if (kode <= 3) return "Berawan";
    if (kode <= 48) return "Berkabut";
    if (kode <= 67) return "Hujan";
    if (kode <= 82) return "Hujan lokal";
    return "Badai petir";
}

async function ambilCuaca() {
    try {
        const response = await fetch(URL_CUACA);   // fetch tanpa opsi = method GET
        if (!response.ok) {
            throw new Error("Status " + response.status);
        }
        const data = await response.json();      // teks JSON -> object
        tampilkanCuaca(data);
    } catch (error) {
        document.getElementById("cuaca-info").innerHTML =
            "Data cuaca gagal dimuat. Periksa koneksi internet. (" + error.message + ")";
    }
}

function tampilkanCuaca(data) {
    const suhu = data.current.temperature_2m;
    const kondisi = teksCuaca(data.current.weather_code);
    const jamUpdate = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

    document.getElementById("cuaca-info").innerHTML =
        `Sekarang <b>${suhu}°C</b> · ${kondisi} · diperbarui pukul ${jamUpdate}`;

    // hourly.time sudah jam WIB (karena timezone=Asia/Jakarta), contoh "2026-12-05T13:00"
    const jam = data.hourly.time.map((t) => t.slice(11, 16));
    const suhuPerJam = data.hourly.temperature_2m;
    const hujanPerJam = data.hourly.precipitation_probability;

    // Saran stok sederhana berdasarkan cuaca
    const peluangHujanMaks = Math.max(...hujanPerJam);
    let saran = "";
    if (peluangHujanMaks >= 60) {
        saran = `🌧️ Peluang hujan hari ini sampai ${peluangHujanMaks}%. Siapkan stok minuman hangat (Hot Chocolate, Tea Latte) lebih banyak.`;
    } else if (suhu >= 28) {
        saran = `☀️ Suhu ${suhu}°C cukup panas. Siapkan stok es dan minuman segar lebih banyak.`;
    } else {
        saran = "🌤️ Cuaca normal. Stok seperti biasa.";
    }
    document.getElementById("cuaca-saran").innerHTML = saran;

    // Chart gabungan: batang = peluang hujan (%), garis = suhu (°C)
    if (chartCuaca) {
        chartCuaca.destroy();
    }
    chartCuaca = new Chart(document.getElementById("chart-cuaca"), {
        data: {
            labels: jam,
            datasets: [
                {
                    type: "line",
                    label: "Suhu (°C)",
                    data: suhuPerJam,
                    borderColor: "#e9a948",
                    backgroundColor: "#e9a948",
                    tension: 0.3,
                    yAxisID: "ySuhu",
                },
                {
                    type: "bar",
                    label: "Peluang hujan (%)",
                    data: hujanPerJam,
                    backgroundColor: "rgba(62, 90, 67, 0.6)",
                    yAxisID: "yHujan",
                },
            ],
        },
        options: {
            maintainAspectRatio: false,
            scales: {
                ySuhu: { type: "linear", position: "left", title: { display: true, text: "°C" } },
                yHujan: {
                    type: "linear", position: "right", min: 0, max: 100,
                    title: { display: true, text: "%" },
                    grid: { drawOnChartArea: false },
                },
            },
        },
    });
}


/* ---------- 3. HARI LIBUR (REST API Nager.Date, method GET) ---------- */

const URL_LIBUR = "https://date.nager.at/api/v3/NextPublicHolidays/ID";

async function ambilLibur() {
    try {
        const response = await fetch(URL_LIBUR);
        if (!response.ok) {
            throw new Error("Status " + response.status);
        }
        const data = await response.json();   // array hari libur, yang paling dekat di urutan pertama
        const libur = data[0];

        const tanggal = new Date(libur.date + "T00:00:00");
        const hariIni = new Date();
        hariIni.setHours(0, 0, 0, 0);
        const sisaHari = Math.round((tanggal - hariIni) / (1000 * 60 * 60 * 24));

        document.getElementById("kartu-libur").innerHTML =
            tanggal.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
        document.getElementById("kartu-libur-ket").innerHTML =
            `${libur.localName} · ${sisaHari} hari lagi`;
    } catch (error) {
        document.getElementById("kartu-libur").innerHTML = "-";
        document.getElementById("kartu-libur-ket").innerHTML = "Data libur gagal dimuat";
    }
}


/* ---------- 4. JALAN SAAT HALAMAN DIBUKA ---------- */
tampilkanPenjualan();
ambilCuaca();
ambilLibur();
setInterval(ambilCuaca, 15 * 60 * 1000);   // perbarui cuaca tiap 15 menit (data real-time)