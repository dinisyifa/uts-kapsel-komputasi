let hariDipilih = 7;
let chartOmzet = null;
let chartTrenMakanan = null;
let chartTrenMinuman = null;


// 1. Data Penjualan

// Ringkasan kartu angka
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

// Grafik omzet harian
function tampilkanOmzet(pesanan) {
    const omzetPerTanggal = {};
    for (let i = hariDipilih - 1; i >= 0; i--) {
        const tanggal = new Date();
        tanggal.setDate(tanggal.getDate() - i);
        const label = tanggal.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
        omzetPerTanggal[label] = 0;
    }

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

// Tabel pesanan terbaru
function tampilkanTabel(pesanan) {
    const terbaru = pesanan.slice(-10).reverse();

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

// Render penjualan
function tampilkanPenjualan() {
    const pesanan = ambilPesanan(hariDipilih);
    tampilkanRingkasan(pesanan);
    tampilkanOmzet(pesanan);
    tampilkanTabel(pesanan);
}

// Filter hari
const tombolFilter = document.querySelectorAll(".filter-btn");
tombolFilter.forEach((tombol) => {
    tombol.addEventListener("click", () => {
        hariDipilih = Number(tombol.dataset.hari);

        tombolFilter.forEach((t) => t.classList.remove("active"));
        tombol.classList.add("active");

        tampilkanPenjualan();
    });
});


// 2. Tren Menu Makanan & Minuman (Wikimedia Pageviews API)

// Pemetaan menu ke Wikipedia
const PETA_WIKI = {
    1:  { label: "Garang Asem",   artikel: "Garang_asem",   warna: "#3e5a43" },
    3:  { label: "Sambal Balado", artikel: "Balado",        warna: "#c85a32" },
    5:  { label: "Gulai",         artikel: "Gulai",         warna: "#e9a948" },
    10: { label: "Pindang",       artikel: "Pindang",       warna: "#4a7c9b" },
    13: { label: "Cappuccino",    artikel: "Kapucino",      warna: "#1d4ed8" },
    14: { label: "Latte",         artikel: "Latte",         warna: "#e11d48" },
    17: { label: "Teh Hitam",     artikel: "Teh_hitam",     warna: "#f59e0b" },
    18: { label: "Matcha",        artikel: "Matcha",        warna: "#10b981" },
    20: { label: "Hot Chocolate", artikel: "Cokelat_panas", warna: "#7c3aed" },
};

const MENU_TREN = foods
    .filter((f) => PETA_WIKI[f.id])
    .map((f) => ({
        id: f.id,
        menuResto: f.nama,
        kategori: f.kategori,
        harga: f.harga,
        ...PETA_WIKI[f.id],
    }));

function formatTanggalWiki(tanggal) {
    const thn = tanggal.getFullYear();
    const bln = String(tanggal.getMonth() + 1).padStart(2, "0");
    const tgl = String(tanggal.getDate()).padStart(2, "0");
    return `${thn}${bln}${tgl}`;
}

async function ambilTrenMenu(infoLibur) {
    const akhir = new Date();
    akhir.setDate(akhir.getDate() - 2);
    const mulai = new Date(akhir);
    mulai.setDate(mulai.getDate() - 29);

    const tglMulai = formatTanggalWiki(mulai);
    const tglAkhir = formatTanggalWiki(akhir);

    const daftarTanggal = [];
    for (let i = 0; i < 30; i++) {
        const d = new Date(mulai);
        d.setDate(mulai.getDate() + i);
        daftarTanggal.push({
            timestamp: formatTanggalWiki(d) + "00",
            label: d.toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
        });
    }

    try {
        const hasilMentah = await Promise.all(
            MENU_TREN.map(async (menu) => {
                const url =
                    "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/" +
                    `id.wikipedia/all-access/user/${encodeURIComponent(menu.artikel)}/daily/${tglMulai}/${tglAkhir}`;

                const response = await fetch(url);
                if (!response.ok) {
                    return null;
                }
                const data = await response.json();
                return { menu, items: data.items };
            })
        );

        const hasilValid = hasilMentah.filter((h) => h !== null);
        if (hasilValid.length === 0) {
            throw new Error("Semua data tren gagal diambil");
        }

        const makanan = hasilValid.filter((h) => h.menu.kategori === "Makanan");
        const minuman = hasilValid.filter((h) => h.menu.kategori === "Minuman");

        const topMakanan = renderChartTren(makanan, daftarTanggal, "tren-info-makanan", "chart-tren-makanan", "makanan");
        const topMinuman = renderChartTren(minuman, daftarTanggal, "tren-info-minuman", "chart-tren-minuman", "minuman");

        tampilkanSaranPromo(topMakanan, topMinuman, infoLibur);
    } catch (error) {
        document.getElementById("tren-info-makanan").innerHTML = "Data gagal dimuat (" + error.message + ")";
        document.getElementById("tren-info-minuman").innerHTML = "Data gagal dimuat (" + error.message + ")";
    }
}

// Render chart kategori & analisis 7 hari terakhir
function renderChartTren(hasilKategori, daftarTanggal, idInfo, idCanvas, jenis) {
    if (hasilKategori.length === 0) {
        document.getElementById(idInfo).innerHTML = "Data tidak tersedia.";
        return null;
    }

    const labels = daftarTanggal.map((t) => t.label);
    let menuTertinggi = null;
    let views7HariTertinggi = -1;
    let perubahanTertinggi = 0;

    const datasets = hasilKategori.map(({ menu, items }) => {
        const petaViews = {};
        items.forEach((item) => {
            petaViews[item.timestamp] = item.views;
        });

        const viewsHarian = daftarTanggal.map((t) => petaViews[t.timestamp] || 0);
        const views7Hari = viewsHarian.slice(-7).reduce((sum, v) => sum + v, 0);
        const views7HariLalu = viewsHarian.slice(-14, -7).reduce((sum, v) => sum + v, 0);
        const perubahan = views7HariLalu > 0
            ? Math.round(((views7Hari - views7HariLalu) / views7HariLalu) * 100)
            : 0;

        if (views7Hari > views7HariTertinggi) {
            views7HariTertinggi = views7Hari;
            perubahanTertinggi = perubahan;
            menuTertinggi = menu;
        }

        return {
            label: menu.label,
            data: viewsHarian,
            borderColor: menu.warna,
            backgroundColor: menu.warna,
            borderWidth: 2.5,
            pointRadius: 2,
            tension: 0.3,
            fill: false,
        };
    });

    const teksPerubahan = perubahanTertinggi >= 0 ? `+${perubahanTertinggi}%` : `${perubahanTertinggi}%`;
    document.getElementById(idInfo).innerHTML =
        `7 hari terakhir: <b>${menuTertinggi.label}</b> (${views7HariTertinggi.toLocaleString("id-ID")} views · ${teksPerubahan} vs minggu lalu)`;

    if (jenis === "makanan" && chartTrenMakanan) {
        chartTrenMakanan.destroy();
    } else if (jenis === "minuman" && chartTrenMinuman) {
        chartTrenMinuman.destroy();
    }

    const chartBaru = new Chart(document.getElementById(idCanvas), {
        type: "line",
        data: { labels, datasets },
        options: {
            maintainAspectRatio: false,
            scales: {
                x: { ticks: { maxTicksLimit: 10 } },
                y: {
                    beginAtZero: true,
                    title: { display: true, text: "Pencarian / Hari" },
                },
            },
        },
    });

    if (jenis === "makanan") {
        chartTrenMakanan = chartBaru;
    } else {
        chartTrenMinuman = chartBaru;
    }

    return { ...menuTertinggi, views7Hari: views7HariTertinggi, perubahan: perubahanTertinggi };
}

// Saran paket promo 7 hari terakhir
function tampilkanSaranPromo(topMakanan, topMinuman, infoLibur) {
    if (!topMakanan || !topMinuman) return;

    const paket = `<b>${topMakanan.menuResto}</b> + <b>${topMinuman.menuResto}</b>`;
    let saran = "";

    if (infoLibur && infoLibur.sisaHari <= 30) {
        saran = `🔥 Berdasarkan tren <b>7 hari terakhir</b> menjelang <b>${infoLibur.nama} (${infoLibur.sisaHari} hari lagi)</b>, minat tertinggi ada di <b>${topMakanan.label}</b> & <b>${topMinuman.label}</b>. Cocok dijadikan paket promo ${paket}!`;
    } else if (infoLibur) {
        saran = `📈 Berdasarkan tren <b>7 hari terakhir</b>, minat tertinggi ada di <b>${topMakanan.label}</b> & <b>${topMinuman.label}</b>. Siapkan paket promo ${paket} menuju ${infoLibur.nama} (${infoLibur.sisaHari} hari lagi).`;
    } else {
        saran = `📈 Berdasarkan tren <b>7 hari terakhir</b>, minat tertinggi ada di <b>${topMakanan.label}</b> & <b>${topMinuman.label}</b>. Cocok dijadikan paket promo ${paket}.`;
    }

    document.getElementById("tren-saran").innerHTML = saran;
}


// 3. Hari Libur Nasional (Nager.Date API)

const URL_LIBUR = "https://date.nager.at/api/v3/NextPublicHolidays/ID";

async function ambilLibur() {
    try {
        const response = await fetch(URL_LIBUR);
        if (!response.ok) {
            throw new Error("Status " + response.status);
        }
        const data = await response.json();
        const libur = data[0];

        const tanggal = new Date(libur.date + "T00:00:00");
        const hariIni = new Date();
        hariIni.setHours(0, 0, 0, 0);
        const sisaHari = Math.round((tanggal - hariIni) / (1000 * 60 * 60 * 24));

        document.getElementById("kartu-libur").innerHTML =
            tanggal.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
        document.getElementById("kartu-libur-ket").innerHTML =
            `${libur.localName} · ${sisaHari} hari lagi`;

        return { nama: libur.localName, sisaHari };
    } catch (error) {
        document.getElementById("kartu-libur").innerHTML = "-";
        document.getElementById("kartu-libur-ket").innerHTML = "Data libur gagal dimuat";
        return null;
    }
}


// 4. Inisialisasi Dashboard

async function muatDashboard() {
    tampilkanPenjualan();
    const infoLibur = await ambilLibur();
    await ambilTrenMenu(infoLibur);
}

muatDashboard();

