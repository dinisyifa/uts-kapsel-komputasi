let toastTimer = null;

// Ambil & simpan keranjang
function ambilCart() {
    const dataTersimpan = localStorage.getItem("spicesip-cart");
    if (dataTersimpan) {
        return JSON.parse(dataTersimpan);
    } else {
        return [];
    }
}

function simpanCart(cart) {
    localStorage.setItem("spicesip-cart", JSON.stringify(cart));
}

// Amankan teks HTML
function escapeHtml(teks) {
    return String(teks || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// ---------- CEK STOK BAHAN (rumus sama dengan stok-bahan.js) ----------
function cartSeninIni() {
    const d = new Date();
    d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function cartHariSejakSenin() {
    return (new Date().getDay() + 6) % 7 + 1;
}

function hitungSisaBahanDasar() {
    if (typeof stokBahan === "undefined" || typeof resep === "undefined" || typeof ambilPesanan !== "function") {
        return null;
    }

    // 1. Porsi terjual sejak Senin (simulasi + checkout asli)
    const porsi = {};
    ambilPesanan(cartHariSejakSenin()).forEach((p) => {
        p.items.forEach((item) => {
            const id = item.id ?? item.menuId;
            porsi[id] = (porsi[id] || 0) + item.qty;
        });
    });

    // 2. Bahan terpakai dari pesanan yang sudah terjadi
    const terpakai = {};
    resep.forEach((r) => {
        const jumlahPorsi = porsi[r.menuId] || 0;
        r.pakai.forEach((b) => {
            terpakai[b.bahan] = (terpakai[b.bahan] || 0) + jumlahPorsi * b.jumlah;
        });
    });

    // 3. Restok sejak Senin
    const senin = cartSeninIni();
    const restok = {};
    try {
        const dataRestok = JSON.parse(localStorage.getItem("spicesip-restok-bahan"));
        if (Array.isArray(dataRestok)) {
            dataRestok
                .filter((r) => r.tanggal >= senin)
                .forEach((r) => {
                    restok[r.nama] = (restok[r.nama] || 0) + r.jumlah;
                });
        }
    } catch (e) {}

    // 4. Peta sisa bahan saat ini
    const sisaMap = {};
    stokBahan.forEach((b) => {
        sisaMap[b.nama] = Math.max(0, b.stokAwal + (restok[b.nama] || 0) - (terpakai[b.nama] || 0));
    });
    return sisaMap;
}

// Sisa bahan setelah dikurangi item yang sedang ada di keranjang
function hitungSisaBahanSetelahCart(cart) {
    const sisaMap = hitungSisaBahanDasar();
    if (!sisaMap) return null;

    cart.forEach((item) => {
        const r = resep.find((x) => x.menuId === item.id);
        if (!r) return;
        r.pakai.forEach((b) => {
            if (b.bahan in sisaMap) {
                sisaMap[b.bahan] = sisaMap[b.bahan] - item.qty * b.jumlah;
            }
        });
    });
    return sisaMap;
}

// Berapa porsi TAMBAHAN yang masih boleh ditambahkan untuk satu menu
function sisaTambahanMenu(id, cart) {
    const daftarCart = cart || ambilCart();
    const sisaMap = hitungSisaBahanSetelahCart(daftarCart);
    if (!sisaMap) return Infinity;

    const r = resep.find((x) => x.menuId === id);
    if (!r) return Infinity;

    return Math.min(
        ...r.pakai.map((p) => {
            if (!(p.bahan in sisaMap)) return Infinity;
            return Math.floor(sisaMap[p.bahan] / p.jumlah);
        })
    );
}

// Total maksimal porsi yang bisa dipesan untuk menu ini (memperhitungkan bahan bersama di cart)
function maksPorsiMenu(id, cart) {
    const daftarCart = cart || ambilCart();
    const item = daftarCart.find((c) => c.id === id);
    const qtyDiCart = item ? item.qty : 0;
    const tambahan = sisaTambahanMenu(id, daftarCart);

    if (tambahan === Infinity) return Infinity;
    return Math.max(0, qtyDiCart + tambahan);
}

// ---------- AKSI KERANJANG ----------
function tambahKeCart(id) {
    const cart = ambilCart();
    const food = foods.find((f) => f.id === id);
    const tambahan = sisaTambahanMenu(id, cart);

    if (tambahan < 1) {
        const maks = maksPorsiMenu(id, cart);
        tampilkanToast(
            maks === 0
                ? `${food.nama}: Persediaan habis`
                : `Maaf! Kami hanya bisa menyajikan ${maks} porsi`
        );
        return;
    }

    const inputCatatan = document.getElementById("catatan-menu-" + id);
    const catatan = inputCatatan ? inputCatatan.value.trim() : "";

    let itemAktif = null;
    for (let i = 0; i < cart.length; i++) {
        if (cart[i].id === id) {
            cart[i].qty++;
            if (inputCatatan) {
                cart[i].catatan = catatan;
            }
            itemAktif = cart[i];
        }
    }

    if (!itemAktif) {
        itemAktif = { id: id, qty: 1, catatan: catatan };
        cart.push(itemAktif);
    }

    simpanCart(cart);
    renderCart();
    if (typeof perbaruiTampilanMenu === "function") {
        perbaruiTampilanMenu();
    }

    tampilkanToast(`${food.nama} (${itemAktif.qty}) di keranjang`);
}

function ubahQty(id, perubahan) {
    const cart = ambilCart();

    if (perubahan > 0) {
        const tambahan = sisaTambahanMenu(id, cart);
        if (tambahan < perubahan) {
            const maks = maksPorsiMenu(id, cart);
            tampilkanToast(
                maks === 0
                    ? "Persediaan habis"
                    : `Maaf! Kami hanya bisa menyajikan ${maks} porsi`
            );
            return;
        }
    }

    for (let i = 0; i < cart.length; i++) {
        if (cart[i].id === id) {
            cart[i].qty = cart[i].qty + perubahan;
        }
    }

    const cartBaru = cart.filter((item) => item.qty > 0);
    simpanCart(cartBaru);
    renderCart();
    if (typeof perbaruiTampilanMenu === "function") {
        perbaruiTampilanMenu();
    }
}

function ubahCatatanItem(id, catatan) {
    const cart = ambilCart();
    for (let i = 0; i < cart.length; i++) {
        if (cart[i].id === id) {
            cart[i].catatan = catatan.trim();
            simpanCart(cart);
            return;
        }
    }
}

function hapusItem(id) {
    const cart = ambilCart();
    const cartBaru = cart.filter((item) => item.id !== id);
    simpanCart(cartBaru);
    renderCart();
    if (typeof perbaruiTampilanMenu === "function") {
        perbaruiTampilanMenu();
    }
}

function kosongkanCart() {
    simpanCart([]);
    renderCart();
    if (typeof perbaruiTampilanMenu === "function") {
        perbaruiTampilanMenu();
    }
}

// Format & hitung total
function formatRupiah(angka) {
    return "Rp " + angka.toLocaleString("id-ID");
}

function hitungTotal(cart) {
    let total = 0;
    for (let i = 0; i < cart.length; i++) {
        const food = foods.find((f) => f.id === cart[i].id);
        total = total + food.harga * cart[i].qty;
    }
    return total;
}

// Badge jumlah & notifikasi toast
function updateCartCount() {
    const badge = document.getElementById("cart-count");
    if (!badge) return;

    const cart = ambilCart();
    let jumlah = 0;
    for (let i = 0; i < cart.length; i++) {
        jumlah = jumlah + cart[i].qty;
    }
    badge.innerHTML = jumlah;
}

function tampilkanToast(pesan) {
    const toast = document.getElementById("toast");
    if (!toast) return;

    toast.innerHTML = pesan;
    toast.style.display = "block";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.style.display = "none";
    }, 2200);
}

// Render tabel keranjang
function renderCart() {
    updateCartCount();
    const cartBody = document.getElementById("cart-body");
    if (!cartBody) return;

    const cart = ambilCart();
    const cartEmpty = document.getElementById("cart-empty");
    const cartContent = document.getElementById("cart-content");

    if (cart.length === 0) {
        cartEmpty.style.display = "block";
        cartContent.style.display = "none";
        return;
    }
    cartEmpty.style.display = "none";
    cartContent.style.display = "block";

    const output = [];
    cart.forEach((item) => {
        const food = foods.find((f) => f.id === item.id);
        const subtotal = food.harga * item.qty;
        const tambahan = sisaTambahanMenu(food.id, cart);
        const batasTercapai = tambahan <= 0;

        const teksCatatan = item.catatan
            ? `<small class="cart-note">Catatan: ${escapeHtml(item.catatan)}</small>`
            : "";

        output.push(
            `<tr>
                <td>
                    ${food.nama}
                    ${teksCatatan}
                </td>
                <td>${formatRupiah(food.harga)}</td>
                <td>
                    <button class="qty-btn" onclick="ubahQty(${food.id}, -1)">-</button>
                    ${item.qty}
                    <button class="qty-btn" onclick="ubahQty(${food.id}, 1)" ${batasTercapai ? "disabled" : ""}>+</button>
                </td>
                <td>${formatRupiah(subtotal)}</td>
                <td><button class="hapus-btn" onclick="hapusItem(${food.id})">Hapus</button></td>
            </tr>`
        );
    });
    cartBody.innerHTML = output.join("");

    document.getElementById("total-harga").innerHTML = formatRupiah(hitungTotal(cart));

    if (typeof renderNutrisiCart === "function") {
        renderNutrisiCart(cart);
    }
}

// Submit pesanan checkout
function submitOrder(event) {
    event.preventDefault();

    const nama = document.getElementById("nama").value;
    const meja = document.getElementById("meja").value;
    const bayar = document.getElementById("bayar").value;
    const inputCatatan = document.getElementById("catatan");
    const catatan = inputCatatan ? inputCatatan.value : "";
    const cart = ambilCart();

    if (cart.length === 0) {
        alert("Keranjang masih kosong.");
        return;
    }
    if (nama === "" || meja === "" || bayar === "") {
        alert("Nama, nomor meja, dan metode bayar wajib diisi.");
        return;
    }

    // Validasi akhir stok bahan sebelum checkout disimpan
    const sisaSetelah = hitungSisaBahanSetelahCart(cart);
    if (sisaSetelah) {
        const bahanKurang = Object.keys(sisaSetelah).filter((k) => sisaSetelah[k] < 0);
        if (bahanKurang.length > 0) {
            alert(
                "Pesanan melebihi persediaan bahan (" +
                bahanKurang.join(", ") +
                "). Silakan kurangi jumlah pesanan di keranjang."
            );
            renderCart();
            return;
        }
    }

    const itemsLengkap = cart.map((item) => {
        const food = foods.find((f) => f.id === item.id);
        return {
            id: item.id,
            qty: item.qty,
            harga: food.harga,
            catatan: item.catatan || "",
        };
    });

    const pesanan = {
        nomor: Date.now(),
        waktu: new Date().toISOString(),
        nama: nama,
        meja: meja,
        bayar: bayar,
        catatan: catatan,
        items: itemsLengkap,
        total: hitungTotal(cart),
        sumber: "checkout",
    };

    const riwayatTersimpan = localStorage.getItem("spicesip-riwayat");
    let riwayat = [];
    if (riwayatTersimpan) {
        riwayat = JSON.parse(riwayatTersimpan);
    }
    riwayat.push(pesanan);
    localStorage.setItem("spicesip-riwayat", JSON.stringify(riwayat));

    document.getElementById("order-success").innerHTML =
        `<h3>Pesanan telah masuk!</h3>
        <p>Terima kasih, ${escapeHtml(nama)}. Pesanan untuk meja ${escapeHtml(meja)} sedang disiapkan.</p>
        <p>Total: ${formatRupiah(pesanan.total)} · Bayar: ${escapeHtml(bayar)}</p>`;

    document.getElementById("order-form").reset();
    kosongkanCart();
    document.getElementById("cart-empty").style.display = "none";
}

renderCart();