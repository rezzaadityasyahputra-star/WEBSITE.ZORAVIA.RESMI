const API_KEY = "a00df44d71e6cab4e3c778035a51df9c";

// Data cadangan lokal menggunakan grid.png
const fallbackItems = [
  { id: 1, title: "Highlight Match #1", category: "populer", score: 9.2, meta: "120K ditonton • 2 jam lalu", image: "grid.png" },
  { id: 2, title: "Review Skor Terbaik Minggu Ini", category: "rating", score: 9.5, meta: "89K ditonton • 5 jam lalu", image: "grid.png" },
  { id: 3, title: "Analisis Pertandingan Seru", category: "populer", score: 8.8, meta: "210K ditonton • 1 hari lalu", image: "grid.png" },
  { id: 4, title: "Kompilasi Momen Terbaik", category: "rating", score: 9.1, meta: "64K ditonton • 2 hari lalu", image: "grid.png" },
  { id: 5, title: "Update Klasemen Terbaru", category: "populer", score: 8.6, meta: "52K ditonton • 3 hari lalu", image: "grid.png" },
  { id: 6, title: "Top Rating Bulan Ini", category: "rating", score: 9.4, meta: "145K ditonton • 4 hari lalu", image: "grid.png" }
];

let items = [...fallbackItems];
let favorites = JSON.parse(localStorage.getItem("cekscore_favs") || "[]");
let currentUser = JSON.parse(localStorage.getItem("cekscore_user") || "null");

// Elemen DOM
const html = document.documentElement;
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const navItems = document.querySelectorAll(".nav-item");
const navSlider = document.getElementById("navSlider");
const tabSections = document.querySelectorAll(".tab-section");
const toastEl = document.getElementById("toast");

// Utilitas Toast
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastEl.classList.remove("show"), 2200);
}

// 1. Light / Dark Mode
const savedTheme = localStorage.getItem("cekscore_theme") || "dark";
applyTheme(savedTheme);

function applyTheme(theme) {
  html.setAttribute("data-theme", theme);
  themeIcon.textContent = theme === "dark" ? "🌙" : "☀️";
  localStorage.setItem("cekscore_theme", theme);
}

themeToggle.addEventListener("click", () => {
  const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
  applyTheme(next);
});

// 2. Navigasi Liquid Glass dengan Efek Geser
function switchTab(index) {
  navItems.forEach((btn, i) => btn.classList.toggle("active", i === index));
  navSlider.style.transform = `translateX(${index * 100}%)`;

  const targetId = navItems[index].dataset.target;
  tabSections.forEach((sec) => {
    sec.classList.toggle("active", sec.id === targetId);
  });

  if (targetId === "tab-favorit") renderFavorites();
  if (targetId === "tab-pencarian") renderGrid("searchGrid", items);
}

navItems.forEach((btn, index) => {
  btn.addEventListener("click", () => switchTab(index));
});

// 3. Render Card Grid (mirip thumbnail YT)
function createCardHTML(item) {
  const isFav = favorites.includes(item.id);
  return `
    <article class="yt-card">
      <div class="thumb-wrap">
        <img
          src="${item.image}"
          alt="${item.title}"
          class="thumb-img"
          loading="lazy"
          onerror="this.src='grid.png'; this.onerror=null;"
        />
        <span class="score-badge">★ ${item.score}</span>
        <button
          type="button"
          class="fav-btn ${isFav ? "active" : ""}"
          data-id="${item.id}"
          aria-label="Tambah ke favorit"
        >
          ${isFav ? "♥" : "♡"}
        </button>
      </div>
      <div class="card-body">
        <h3 class="card-title">${item.title}</h3>
        <div class="card-meta">
          <span>${item.meta}</span>
        </div>
      </div>
    </article>
  `;
}

function renderGrid(containerId, list) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = list.map(createCardHTML).join("");
  bindFavoriteButtons(container);
}

function bindFavoriteButtons(scope) {
  scope.querySelectorAll(".fav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.id);
      if (favorites.includes(id)) {
        favorites = favorites.filter((f) => f !== id);
        showToast("Dihapus dari favorit");
      } else {
        favorites.push(id);
        showToast("Ditambahkan ke favorit");
      }
      localStorage.setItem("cekscore_favs", JSON.stringify(favorites));
      updateFavUI();
    });
  });
}

function updateFavUI() {
  document.getElementById("favCount").textContent = `${favorites.length} item`;
  document.getElementById("statFav").textContent = favorites.length;
  renderGrid("homeGrid", getFilteredHomeItems());
  renderFavorites();
}

function renderFavorites() {
  const favList = items.filter((item) => favorites.includes(item.id));
  const emptyEl = document.getElementById("favEmpty");
  emptyEl.style.display = favList.length === 0 ? "block" : "none";
  renderGrid("favoritGrid", favList);
}

// 4. Filter Pill di Home
let activeFilter = "all";
function getFilteredHomeItems() {
  if (activeFilter === "all") return items;
  return items.filter((item) => item.category === activeFilter);
}

document.querySelectorAll(".filter-pills .pill-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-pills .pill-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    renderGrid("homeGrid", getFilteredHomeItems());
  });
});

// 5. Pencarian
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");

function doSearch() {
  const q = searchInput.value.trim().toLowerCase();
  const result = q
    ? items.filter((item) => item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q))
    : items;
  renderGrid("searchGrid", result);
}

searchInput.addEventListener("input", doSearch);
searchBtn.addEventListener("click", doSearch);

// 6. Auth (Login / Register / Tamu)
const authTabs = document.querySelectorAll(".auth-tab");
const authIndicator = document.getElementById("authIndicator");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const guestLoginBtn = document.getElementById("guestLoginBtn");
const authCard = document.getElementById("authCard");
const profileCard = document.getElementById("profileCard");
const logoutBtn = document.getElementById("logoutBtn");

authTabs.forEach((tab, idx) => {
  tab.addEventListener("click", () => {
    authTabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    authIndicator.style.transform = `translateX(${idx * 100}%)`;
    const isLogin = tab.dataset.auth === "login";
    loginForm.classList.toggle("active", isLogin);
    registerForm.classList.toggle("active", !isLogin);
  });
});

function setUser(user) {
  currentUser = user;
  if (user) {
    localStorage.setItem("cekscore_user", JSON.stringify(user));
    authCard.style.display = "none";
    profileCard.style.display = "block";
    document.getElementById("profileName").textContent = user.name;
    document.getElementById("profileRole").textContent = user.role;
    document.getElementById("profileAvatar").textContent = user.name.charAt(0).toUpperCase();
    document.getElementById("statFav").textContent = favorites.length;
  } else {
    localStorage.removeItem("cekscore_user");
    authCard.style.display = "block";
    profileCard.style.display = "none";
  }
}

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value.trim();
  const name = email.split("@")[0] || "Pengguna";
  setUser({ name, role: email });
  showToast(`Selamat datang, ${name}!`);
});

registerForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  setUser({ name, role: email });
  showToast(`Akun berhasil dibuat, halo ${name}!`);
});

guestLoginBtn.addEventListener("click", () => {
  setUser({ name: "Tamu", role: "Masuk sebagai Tamu" });
  showToast("Masuk sebagai Tamu");
});

logoutBtn.addEventListener("click", () => {
  setUser(null);
  showToast("Berhasil keluar");
});

// 7. Inisialisasi API (menggunakan API_KEY yang diberikan, fallback otomatis ke grid.png)
async function loadData() {
  try {
    // Contoh endpoint TMDB populer (jika API_KEY berasal dari TMDB)
    const res = await fetch(`https://api.themoviedb.org/3/movie/popular?api_key=${API_KEY}&language=id-ID&page=1`);
    if (!res.ok) throw new Error("API tidak merespons");
    const data = await res.json();
    if (Array.isArray(data.results) && data.results.length > 0) {
      items = data.results.slice(0, 12).map((m, i) => ({
        id: m.id,
        title: m.title || `Item #${i + 1}`,
        category: m.vote_average >= 7 ? "rating" : "populer",
        score: Number(m.vote_average || 0).toFixed(1),
        meta: `${m.release_date || "Terbaru"} • ${Math.round(m.popularity || 0)} views`,
        image: m.backdrop_path ? `https://image.tmdb.org/t/p/w500${m.backdrop_path}` : "grid.png"
      }));
    }
  } catch {
    // Tetap gunakan fallbackItems dengan grid.png jika offline atau API gagal
    items = [...fallbackItems];
  }
  updateFavUI();
}

// Jalankan saat halaman dimuat
setUser(currentUser);
loadData();
