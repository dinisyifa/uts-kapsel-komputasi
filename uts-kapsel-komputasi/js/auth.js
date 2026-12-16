// Login simulasi front-end. Untuk produksi, autentikasi wajib dilakukan di backend.
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("owner-login-form");
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const username = document.getElementById("owner-username").value.trim();
      const password = document.getElementById("owner-password").value;
      const error = document.getElementById("login-error");
      if (username === "spice" && password === "sip") {
        localStorage.setItem("spicesip-owner-login", "true");
        const tujuan = new URLSearchParams(location.search).get("next");
        location.href = tujuan === "dashboard.html" ? "dashboard.html" : "dashboard.html";
      } else {
        error.textContent = "Username atau password belum tepat.";
      }
    });
  }
  const logout = document.getElementById("logout-owner");
  if (logout) logout.addEventListener("click", () => {
    localStorage.removeItem("spicesip-owner-login");
    location.href = "login.html";
  });
});
