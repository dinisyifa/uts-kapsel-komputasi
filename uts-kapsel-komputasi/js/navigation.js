// Navigasi bersama untuk seluruh halaman Spice & Sip.
document.addEventListener("DOMContentLoaded", () => {
    const navbar = document.querySelector(".navbar");
    if (!navbar) return;

    const links = navbar.querySelector(".nav-links");
    if (!links) return;

    const sudahLogin = localStorage.getItem("spicesip-owner-login") === "true";

    // Tambahkan tautan dashboard jika belum tersedia.
    if (!links.querySelector('a[href="dashboard.html"]')) {
        const dashboard = document.createElement("a");
        dashboard.href = "dashboard.html";
        dashboard.textContent = "Dashboard";
        links.appendChild(dashboard);
    }

    // Tampilkan Login hanya saat belum login.
    const loginLinks = links.querySelectorAll('a[href*="login.html"]');
    if (sudahLogin) {
        loginLinks.forEach((link) => link.remove());
    } else if (loginLinks.length === 0) {
        const login = document.createElement("a");
        login.href = "login.html";
        login.textContent = "Login";
        links.appendChild(login);
    } else {
        loginLinks.forEach((link) => {
            link.textContent = "Login";
        });
    }

    const current = location.pathname.split("/").pop() || "index.html";
    links.querySelectorAll("a").forEach((link) => {
        if (link.getAttribute("href") === current) link.classList.add("active");
    });

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "nav-toggle";
    toggle.setAttribute("aria-label", "Buka menu navigasi");
    toggle.setAttribute("aria-expanded", "false");
    toggle.innerHTML = "<span></span><span></span><span></span>";
    navbar.insertBefore(toggle, links);

    toggle.addEventListener("click", () => {
        const terbuka = links.classList.toggle("is-open");
        toggle.classList.toggle("is-open", terbuka);
        toggle.setAttribute("aria-expanded", String(terbuka));
        toggle.setAttribute("aria-label", terbuka ? "Tutup menu navigasi" : "Buka menu navigasi");
    });
});