let kategoriAktif = "Semua";

const menuList = document.getElementById("menu-list");
const menuEmpty = document.getElementById("menu-empty");
const searchInput = document.getElementById("search");
const filterButtons = document.querySelectorAll(".filter-btn");

// Format keterangan porsi agar jelas konteksnya
function formatPorsi(food) {
    if (food.kategori === "Minuman") {
        return `${food.porsi} gelas (ukuran Tall)`;
    }
    return `${food.porsi} pax (untuk ${food.porsi} orang)`;
}

// Label status ketersediaan di kartu menu (tanpa menampilkan angka sisa stok)
function buatInfoStok(id, qty, cart) {
    const tambahan = sisaTambahanMenu(id, cart);
    const maks = maksPorsiMenu(id, cart);

    if (maks === Infinity) return "";

    if (maks === 0) {
        return `<p class="menu-stok habis">Persediaan habis</p>`;
    }
    if (qty > 0 && tambahan <= 0) {
        return `<p class="menu-stok menipis">Maaf! Kami hanya bisa menyajikan ${maks} porsi</p>`;
    }
    if (tambahan <= 5) {
        return `<p class="menu-stok menipis">Persediaan terbatas</p>`;
    }
    return "";
}

// Tombol tambah atau kontrol kuantitas
function buatKontrolQty(id, qty, cart) {
    const tambahan = sisaTambahanMenu(id, cart);

    if (qty > 0) {
        return `
            <div class="qty-control">
                <button class="qty-step" type="button" onclick="ubahQty(${id}, -1)">−</button>
                <span class="qty-angka"><b>${qty}</b> di keranjang</span>
                <button class="qty-step" type="button" onclick="ubahQty(${id}, 1)" ${tambahan <= 0 ? "disabled" : ""}>+</button>
            </div>
        `;
    }

    if (tambahan <= 0) {
        return `
            <button class="add-button" type="button" disabled>
                Persediaan habis
            </button>
        `;
    }

    return `
        <button class="add-button" type="button" onclick="tambahKeCart(${id})">
            + Tambah ke Keranjang
        </button>
    `;
}

// Bar melayang langsung menuju keranjang
function updateBarKeranjang(cart) {
    let bar = document.getElementById("floating-cart-bar");
    if (!bar) {
        bar = document.createElement("div");
        bar.id = "floating-cart-bar";
        bar.className = "floating-cart-bar";
        document.body.appendChild(bar);
    }

    const totalItem = cart.reduce((sum, item) => sum + item.qty, 0);
    if (totalItem === 0) {
        bar.style.display = "none";
        return;
    }

    bar.style.display = "flex";
    bar.innerHTML = `
        <div class="floating-cart-info">
            <strong>${totalItem} item</strong> di keranjang · <span>${formatRupiah(hitungTotal(cart))}</span>
        </div>
        <a href="cart.html" class="floating-cart-btn">Lihat Keranjang →</a>
    `;
}

// Perbarui status & tombol di semua kartu tanpa mereset input catatan
function perbaruiTampilanMenu() {
    const cart = ambilCart();

    foods.forEach((food) => {
        const item = cart.find((c) => c.id === food.id);
        const qty = item ? item.qty : 0;

        const wadahAksi = document.getElementById("aksi-menu-" + food.id);
        if (wadahAksi) {
            wadahAksi.innerHTML = buatKontrolQty(food.id, qty, cart);
        }

        const wadahStok = document.getElementById("stok-menu-" + food.id);
        if (wadahStok) {
            wadahStok.innerHTML = buatInfoStok(food.id, qty, cart);
        }

        if (qty === 0) {
            const inputCatatan = document.getElementById("catatan-menu-" + food.id);
            if (inputCatatan && document.activeElement !== inputCatatan) {
                inputCatatan.value = "";
            }
        }
    });

    updateBarKeranjang(cart);
}

// Kartu menu
function buatKartuMenu(food, cart) {
    const label = labelKalori(food.nutrisi.kalori, food.kategori);
    const bahan = cariBahan(food.id);
    const itemCart = cart.find((c) => c.id === food.id);
    const qty = itemCart ? itemCart.qty : 0;
    const catatan = itemCart ? itemCart.catatan || "" : "";

    return `
        <article class="menu-card">

            <span class="menu-category">${food.kategori}</span>
            <span class="nutri-label ${label.kelas}">${label.teks}</span>

            <h2>${food.nama}</h2>

            <p class="menu-price">${formatRupiah(food.harga)}</p>

            <p class="menu-description">${food.deskripsi}</p>

            <p class="menu-portion"><strong>Porsi:</strong> ${formatPorsi(food)}</p>

            <div class="nutrition">
                <h3>Informasi Nutrisi</h3>
                <p>Kalori: ${food.nutrisi.kalori} kkal</p>
                <p>Protein: ${food.nutrisi.protein} g</p>
                <p>Lemak: ${food.nutrisi.lemak} g</p>
                <p>Karbohidrat: ${food.nutrisi.karbohidrat} g</p>
            </div>

            <p class="menu-bahan"><strong>Bahan:</strong> ${bahan.join(", ")}</p>

            <div id="stok-menu-${food.id}">
                ${buatInfoStok(food.id, qty, cart)}
            </div>

            <input
                type="text"
                class="menu-note-input"
                id="catatan-menu-${food.id}"
                placeholder="Catatan menu (opsional, mis. tidak pedas)"
                value="${escapeHtml(catatan)}"
                oninput="ubahCatatanItem(${food.id}, this.value)"
            >

            <div class="menu-aksi" id="aksi-menu-${food.id}">
                ${buatKontrolQty(food.id, qty, cart)}
            </div>

        </article>
    `;
}

// Render daftar menu
function tampilkanMenu() {
    const kataKunci = searchInput.value.toLowerCase().trim();
    const cart = ambilCart();

    const menuTerfilter = foods.filter((food) => {
        const cocokNama = food.nama.toLowerCase().includes(kataKunci);
        const cocokKategori = kategoriAktif === "Semua" || food.kategori === kategoriAktif;
        return cocokNama && cocokKategori;
    });

    if (menuTerfilter.length === 0) {
        menuList.innerHTML = "";
        menuEmpty.style.display = "block";
        updateBarKeranjang(cart);
        return;
    }

    menuEmpty.style.display = "none";
    menuList.innerHTML = menuTerfilter.map((food) => buatKartuMenu(food, cart)).join("");
    updateBarKeranjang(cart);
}

// Pencarian & filter kategori
searchInput.addEventListener("input", tampilkanMenu);

filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
        kategoriAktif = button.dataset.kategori;

        filterButtons.forEach((btn) => {
            btn.classList.remove("active");
        });
        button.classList.add("active");

        tampilkanMenu();
    });
});

// Sinkron otomatis jika ada restok/checkout di tab lain
window.addEventListener("storage", (e) => {
    if (e.key === "spicesip-restok-bahan" || e.key === "spicesip-riwayat" || e.key === "spicesip-cart") {
        perbaruiTampilanMenu();
    }
});

tampilkanMenu();