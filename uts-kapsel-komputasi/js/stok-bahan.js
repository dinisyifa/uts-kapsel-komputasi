// ===================================================
// stok-bahan.js — Stok BAHAN minggu ini (Dashboard Pemilik)
// sisa bahan = stok Senin + restok sejak Senin − (porsi terjual sejak Senin × takaran resep)
// Porsi terjual diambil dari ambilPesanan() di data-penjualan.js
// (data simulasi Senin s/d kemarin + checkout asli), jadi stok langsung beragam.
// Butuh: Chart.js, foods (food.json), data-penjualan.js, stokBahan & resep (stok-bahan.json)
// ===================================================

const KEY_RIWAYAT = "spicesip-riwayat";
const KEY_RESTOK_BAHAN = "spicesip-restok-bahan";
const WARNA_STOK = { aman: "#3e5a43", menipis: "#e8a33d", habis: "#c0392b" };

let chartStokBahan = null;
let chartStatusStok = null;
let filterStok = "semua";

// ---------- TANGGAL ----------
function hariIniStok() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

// tanggal Senin minggu ini, "YYYY-MM-DD"
function seninIniStok() {
  const d = new Date();
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);    // Minggu mundur 6 hari, Senin 0 hari
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

// jumlah hari dari Senin sampai hari ini (Senin = 1, Sabtu = 6, Minggu = 7)
function hariSejakSenin() {
  return (new Date().getDay() + 6) % 7 + 1;
}

function bacaArray(kunci) {
  try {
    const data = JSON.parse(localStorage.getItem(kunci));
    return Array.isArray(data) ? data : [];
  } catch (e) {
    return [];
  }
}

// format angka + satuan, contoh "2.350 g"
function formatJumlah(angka, satuan) {
  return Math.round(angka).toLocaleString("id-ID") + " " + satuan;
}

// ---------- HITUNG STOK BAHAN ----------
function hitungStokBahan() {
  // 1. porsi terjual sejak Senin per menu (simulasi + checkout asli, dari data-penjualan.js)
  const porsi = {};
  ambilPesanan(hariSejakSenin())
    .forEach(p => p.items.forEach(item => {
      const id = item.id ?? item.menuId;
      porsi[id] = (porsi[id] || 0) + item.qty;
    }));

  // 2. bahan terpakai = porsi × takaran resep
  const terpakai = {};
  resep.forEach(r => {
    const jumlahPorsi = porsi[r.menuId] || 0;
    r.pakai.forEach(b => {
      terpakai[b.bahan] = (terpakai[b.bahan] || 0) + jumlahPorsi * b.jumlah;
    });
  });

  // 3. restok bahan sejak Senin
  const senin = seninIniStok();
  const restok = {};
  bacaArray(KEY_RESTOK_BAHAN)
    .filter(r => r.tanggal >= senin)
    .forEach(r => { restok[r.nama] = (restok[r.nama] || 0) + r.jumlah; });

  // 4. sisa + status
  return stokBahan.map(b => {
    const sisa = Math.max(0, b.stokAwal + (restok[b.nama] || 0) - (terpakai[b.nama] || 0));
    let status = "aman";
    if (sisa === 0) status = "habis";
    else if (sisa <= b.minimum) status = "menipis";
    return {
      nama: b.nama,
      satuan: b.satuan,
      kelompok: b.kelompok,
      stokAwal: b.stokAwal,
      sisa: sisa,
      minimum: b.minimum,
      terpakai: terpakai[b.nama] || 0,
      restok: restok[b.nama] || 0,
      persen: Math.round(sisa / b.stokAwal * 100),          // dipakai di chart
      persenMin: Math.round(b.minimum / b.stokAwal * 100),
      status: status
    };
  });
}

// berapa porsi tiap menu yang masih bisa dibuat dengan sisa bahan
function porsiBisaDibuat(bahan) {
  return resep.map(r => {
    const bisa = Math.min(...r.pakai.map(p => {
      const b = bahan.find(x => x.nama === p.bahan);
      return b ? Math.floor(b.sisa / p.jumlah) : Infinity;
    }));
    const food = foods.find(f => f.id === r.menuId);
    return { nama: food ? food.nama : "Menu " + r.menuId, bisa: bisa };
  });
}

// ---------- CHART 1: DOUGHNUT STATUS + TEKS PERLU RESTOK ----------
function gambarStatusStok(semua) {
  const jumlah = {
    aman: semua.filter(d => d.status === "aman").length,
    menipis: semua.filter(d => d.status === "menipis").length,
    habis: semua.filter(d => d.status === "habis").length
  };

  if (chartStatusStok) chartStatusStok.destroy();
  chartStatusStok = new Chart(document.getElementById("chart-status-stok"), {
    type: "doughnut",
    data: {
      labels: ["Aman (" + jumlah.aman + ")", "Menipis (" + jumlah.menipis + ")", "Habis (" + jumlah.habis + ")"],
      datasets: [{
        data: [jumlah.aman, jumlah.menipis, jumlah.habis],
        backgroundColor: [WARNA_STOK.aman, WARNA_STOK.menipis, WARNA_STOK.habis],
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "60%",
      plugins: {
        legend: { position: "bottom" },
        title: { display: true, text: "Status " + semua.length + " bahan utama" }
      }
    }
  });

  // teks bahan yang perlu restok
  const perlu = semua.filter(d => d.status === "habis")
    .concat(semua.filter(d => d.status === "menipis").sort((a, b) => a.persen - b.persen));
  const el = document.getElementById("stok-perlu");
  el.textContent = perlu.length
    ? "Perlu restok: " + perlu.map(d => d.nama + " (sisa " + formatJumlah(d.sisa, d.satuan) + ")").join(", ")
    : "Semua bahan aman sampai restok Senin.";
  el.classList.toggle("stok-aman", perlu.length === 0);

  // teks menu yang hampir tidak bisa dibuat (<= 5 porsi)
  const terdampak = porsiBisaDibuat(semua).filter(m => m.bisa <= 5).sort((a, b) => a.bisa - b.bisa);
  document.getElementById("stok-menu-terdampak").textContent = terdampak.length
    ? "Menu terdampak: " + terdampak.map(m => m.nama + " (" + (m.bisa === 0 ? "tidak bisa dibuat" : "sisa " + m.bisa + " porsi") + ")").join(", ")
    : "";
}

// ---------- CHART 2: BAR % SISA BAHAN + TANDA BATAS MINIMUM ----------
// Satuan bahan berbeda-beda (g, ml, butir), jadi chart memakai persen dari stok Senin.
function gambarStokBahan(data) {
  document.getElementById("stok-chart-box").style.height = (data.length * 30 + 70) + "px";

  if (chartStokBahan) chartStokBahan.destroy();
  chartStokBahan = new Chart(document.getElementById("chart-stok-bahan"), {
    type: "bar",
    data: {
      labels: data.map(d => d.nama),
      datasets: [
        {
          type: "bar",
          label: "Sisa bahan (% dari stok Senin)",
          data: data.map(d => d.persen),
          backgroundColor: data.map(d => WARNA_STOK[d.status]),
          borderRadius: 4,
          order: 2
        },
        {
          type: "line",
          label: "Batas minimum",
          data: data.map(d => d.persenMin),
          showLine: false,
          pointStyle: "line",
          pointRotation: 90,
          pointRadius: 9,
          pointBorderWidth: 3,
          borderColor: "#30352f",
          order: 1
        }
      ]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        tooltip: {
          callbacks: {
            label: ctx => {
              const d = data[ctx.dataIndex];
              return ctx.datasetIndex === 0
                ? "Sisa " + formatJumlah(d.sisa, d.satuan) + " dari " + formatJumlah(d.stokAwal, d.satuan) + " (" + d.persen + "%)"
                : "Minimum " + formatJumlah(d.minimum, d.satuan);
            },
            afterBody: items => {
              const d = data[items[0].dataIndex];
              return "Terpakai sejak Senin: " + formatJumlah(d.terpakai, d.satuan)
                + (d.restok ? "\nRestok minggu ini: +" + formatJumlah(d.restok, d.satuan) : "");
            }
          }
        }
      },
      scales: {
        x: { beginAtZero: true, suggestedMax: 100, ticks: { callback: v => v + "%" } },
        y: { ticks: { autoSkip: false } }
      }
    }
  });
}

// ---------- FORM RESTOK BAHAN ----------
function isiPilihanRestok() {
  document.getElementById("restok-bahan").innerHTML = stokBahan
    .map(b => `<option value="${b.nama}">${b.nama} (${b.satuan})</option>`)
    .join("");
  gantiSatuanRestok();
}

function gantiSatuanRestok() {
  const b = stokBahan.find(x => x.nama === document.getElementById("restok-bahan").value);
  document.getElementById("restok-satuan").textContent = b ? b.satuan : "";
}

function simpanRestok(event) {
  event.preventDefault();
  const nama = document.getElementById("restok-bahan").value;
  const jumlah = Number(document.getElementById("restok-jumlah").value);
  if (!jumlah || jumlah < 1) return;

  const data = bacaArray(KEY_RESTOK_BAHAN);
  data.push({ nama: nama, jumlah: jumlah, tanggal: hariIniStok() });
  try { localStorage.setItem(KEY_RESTOK_BAHAN, JSON.stringify(data)); } catch (e) {}

  document.getElementById("restok-jumlah").value = "";
  renderStokBahan();
}

// ---------- RENDER ----------
function renderStokBahan() {
  // isi ulang dropdown kalau kosong (misalnya terhapus script lain)
  const pilihan = document.getElementById("restok-bahan");
  if (pilihan && pilihan.options.length === 0) isiPilihanRestok();

  const semua = hitungStokBahan();
  gambarStatusStok(semua);
  const tampil = filterStok === "semua" ? semua : semua.filter(d => d.kelompok === filterStok);
  gambarStokBahan(tampil);
}

document.querySelectorAll(".stok-filter").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".stok-filter").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    filterStok = btn.dataset.kelompok;
    renderStokBahan();
  });
});

isiPilihanRestok();
window.addEventListener("load", () => {
  // jalankan lagi setelah semua script selesai dimuat
  if (document.getElementById("restok-bahan").options.length === 0) isiPilihanRestok();
});

document.getElementById("restok-bahan").addEventListener("change", gantiSatuanRestok);
document.getElementById("form-restok").addEventListener("submit", simpanRestok);

// checkout di tab lain -> stok bahan di dashboard langsung berubah
window.addEventListener("storage", e => {
  if (e.key === KEY_RIWAYAT || e.key === KEY_RESTOK_BAHAN) renderStokBahan();
});

renderStokBahan();