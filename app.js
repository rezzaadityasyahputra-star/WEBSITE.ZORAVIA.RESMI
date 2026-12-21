const API_KEY = "a00df44d71e6cab4e3c778035a51df9c";

let items = [];
let favorites = JSON.parse(localStorage.getItem("cekscore_favs") || "[]");
let likes = JSON.parse(localStorage.getItem("cekscore_likes") || "[]");
let currentUser = JSON.parse(localStorage.getItem("cekscore_user") || "null");
let privacySettings = JSON.parse(
  localStorage.getItem("cekscore_privacy") || '{"privateProfile":false,"safeSearch":false}'
);

// Elemen DOM
const html = document.documentElement;
const themeToggle = document.getElementById("themeToggle");
const themeIconUse = document.querySelector("#themeIconSvg use");
const navItems = document.querySelectorAll(".nav-item");
const navSlider = document.getElementById("navSlider");
const tabSections = document.querySelectorAll(".tab-section");
const toastEl = document.getElementById("toast");
const homeStatus = document.getElementById("homeStatus");
const searchStatus = document.getElementById("searchStatus");

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastEl.classList.remove("show"), 2000);
}

// 1. Tema Light / Dark
const savedTheme = localStorage.getItem("cekscore_theme") || "light";
applyTheme(savedTheme);

function applyTheme(theme) {
  html.setAttribute("data-theme", theme);
  themeIconUse.setAttribute("href", theme === "light" ? "#ic-sun" : "#ic-moon");
  localStorage.setItem("cekscore_theme", theme);
}

themeToggle.addEventListener("click", () => {
  const next = html.getAttribute("data-theme") === "light" ? "dark" : "light";
  applyTheme(next);
});

// 2. Navigasi Liquid Glass geser
function switchTab(index) {
  navItems.forEach((btn, i) => btn.classList.toggle("active", i === index));
  navSlider.style.transform = `translateX(${index * 100}%)`;

  const targetId = navItems[index].dataset.target;
  tabSections.forEach((sec) => {
    sec.classList.toggle("active", sec.id === targetId);
  });

  if (targetId === "tab-favorit") renderFavorites();
  if (targetId === "tab-pencarian") renderSearchResults(items);
  if (targetId === "tab-profile") renderProfileHub();
}

navItems.forEach((btn, index) => {
  btn.addEventListener("click", () => switchTab(index));
});

// 3. Render Card Grid (mirip thumbnail YT) + Suka & Favorit
function createCardHTML(item) {
  const isFav = favorites.includes(item.id);
  const isLiked = likes.includes(item.id);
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
        <span class="score-badge">
          <svg class="cs-icon cs-icon-sm"><use href="#ic-star"></use></svg>
          <span>${item.score}</span>
        </span>
        <div class="card-actions-overlay">
          <button
            type="button"
            class="mini-action-btn like-btn ${isLiked ? "liked" : ""}"
            data-id="${item.id}"
            aria-label="Suka"
            title="Suka"
          >
            <svg class="cs-icon cs-icon-sm"><use href="#ic-heart"></use></svg>
          </button>
          <button
            type="button"
            class="mini-action-btn fav-btn ${isFav ? "faved" : ""}"
            data-id="${item.id}"
            aria-label="Favorit"
            title="Favorit"
          >
            <svg class="cs-icon cs-icon-sm"><use href="#ic-bookmark"></use></svg>
          </button>
        </div>
      </div>
      <div class="card-body">
        <h3 class="card-title">${item.title}</h3>
        <div class="card-meta">${item.meta}</div>
      </div>
    </article>
  `;
}

function renderGrid(containerId, list) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = list.map(createCardHTML).join("");
  bindCardActions(container);
}

function pulseButton(btn) {
  btn.classList.remove("pulse-anim");
  void btn.offsetWidth;
  btn.classList.add("pulse-anim");
}

function bindCardActions(scope) {
  scope.querySelectorAll(".like-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      pulseButton(btn);
      const id = Number(btn.dataset.id);
      if (likes.includes(id)) {
        likes = likes.filter((x) => x !== id);
        showToast("Dihapus dari Suka");
      } else {
        likes.push(id);
        showToast("Ditambahkan ke Suka");
      }
      localStorage.setItem("cekscore_likes", JSON.stringify(likes));
      refreshAllViews();
    });
  });

  scope.querySelectorAll(".fav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      pulseButton(btn);
      const id = Number(btn.dataset.id);
      if (favorites.includes(id)) {
        favorites = favorites.filter((f) => f !== id);
        showToast("Dihapus dari Favorit");
      } else {
        favorites.push(id);
        showToast("Ditambahkan ke Favorit");
      }
      localStorage.setItem("cekscore_favs", JSON.stringify(favorites));
      refreshAllViews();
    });
  });
}

function refreshAllViews() {
  document.getElementById("favCount").textContent = `${favorites.length} item`;
  renderGrid("homeGrid", getFilteredHomeItems());
  renderFavorites();
  renderProfileHub();
}

function renderFavorites() {
  const favList = items.filter((item) => favorites.includes(item.id));
  const emptyEl = document.getElementById("favEmpty");
  emptyEl.style.display = favList.length === 0 ? "block" : "none";
  renderGrid("favoritGrid", favList);
}

// 4. Filter Pill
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

// 5. Pencarian langsung dari API data
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");

function renderSearchResults(list) {
  renderGrid("searchGrid", list);
  if (list.length === 0) {
    searchStatus.textContent = "Data tidak ditemukan.";
    searchStatus.style.display = "block";
  } else {
    searchStatus.style.display = "none";
  }
}

async function doSearch() {
  const q = searchInput.value.trim();
  if (!q) {
    renderSearchResults(items);
    return;
  }

  try {
    searchStatus.textContent = "Mencari...";
    searchStatus.style.display = "block";
    const res = await fetch(
      `https://api.themoviedb.org/3/search/movie?api_key=${API_KEY}&language=id-ID&query=${encodeURIComponent(q)}`
    );
    if (!res.ok) throw new Error("Gagal mencari");
    const data = await res.json();
    const results = (data.results || []).map(mapApiItem);
    renderSearchResults(results);
  } catch {
    const local = items.filter((item) => item.title.toLowerCase().includes(q.toLowerCase()));
    renderSearchResults(local);
  }
}

searchInput.addEventListener("input", () => {
  const q = searchInput.value.trim().toLowerCase();
  if (privacySettings.safeSearch) {
    renderSearchResults(q ? items.filter((item) => item.title.toLowerCase().includes(q)) : items);
    return;
  }
  const filtered = q
    ? items.filter((item) => item.title.toLowerCase().includes(q))
    : items;
  renderSearchResults(filtered);
});

searchBtn.addEventListener("click", doSearch);

// 6. Auth (Login / Register / Tamu) + Fitur Privasi, Suka, Favorit setelah Login
const authTabs = document.querySelectorAll(".auth-tab");
const authIndicator = document.getElementById("authIndicator");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const guestLoginBtn = document.getElementById("guestLoginBtn");
const authCard = document.getElementById("authCard");
const profileCard = document.getElementById("profileCard");
const logoutBtn = document.getElementById("logoutBtn");

const hubPillBtns = document.querySelectorAll(".hub-pill-btn");
const hubPanels = document.querySelectorAll(".hub-panel");
const privPrivateToggle = document.getElementById("privPrivateToggle");
const privSafeSearchToggle = document.getElementById("privSafeSearchToggle");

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

hubPillBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    hubPillBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const targetHub = btn.dataset.hub;
    hubPanels.forEach((panel) => {
      panel.classList.toggle("active", panel.id === `hub-${targetHub}`);
    });
  });
});

function syncPrivacyUI() {
  privPrivateToggle.classList.toggle("on", Boolean(privacySettings.privateProfile));
  privSafeSearchToggle.classList.toggle("on", Boolean(privacySettings.safeSearch));
  localStorage.setItem("cekscore_privacy", JSON.stringify(privacySettings));
}

privPrivateToggle.addEventListener("click", () => {
  privacySettings.privateProfile = !privacySettings.privateProfile;
  syncPrivacyUI();
  showToast(privacySettings.privateProfile ? "Profil Privat aktif" : "Profil Publik aktif");
});

privSafeSearchToggle.addEventListener("click", () => {
  privacySettings.safeSearch = !privacySettings.safeSearch;
  syncPrivacyUI();
  showToast(privacySettings.safeSearch ? "Pencarian Aman aktif" : "Pencarian Aman nonaktif");
});

function renderMiniList(containerId, idArray, emptyText) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const matched = items.filter((it) => idArray.includes(it.id));
  if (matched.length === 0) {
    container.innerHTML = `<div class="hub-empty">${emptyText}</div>`;
    return;
  }
  container.innerHTML = matched
    .map(
      (it) => `
      <div class="mini-saved-item">
        <span class="mini-saved-title">${it.title}</span>
        <span class="mini-saved-score">★ ${it.score}</span>
      </div>
    `
    )
    .join("");
}

function renderProfileHub() {
  document.getElementById("hubLikeCount").textContent = likes.length;
  document.getElementById("hubFavCount").textContent = favorites.length;
  syncPrivacyUI();
  renderMiniList("hubLikeList", likes, "Belum ada item yang disukai.");
  renderMiniList("hubFavList", favorites, "Belum ada item di favorit.");
}

function setUser(user) {
  currentUser = user;
  if (user) {
    localStorage.setItem("cekscore_user", JSON.stringify(user));
    authCard.style.display = "none";
    profileCard.style.display = "block";
    document.getElementById("profileName").textContent = user.name;
    document.getElementById("profileRole").textContent = user.role;
    document.getElementById("profileAvatar").textContent = user.name.charAt(0).toUpperCase();
    renderProfileHub();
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
  showToast(`Selamat datang, ${name}`);
});

registerForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  setUser({ name, role: email });
  showToast(`Akun dibuat, halo ${name}`);
});

guestLoginBtn.addEventListener("click", () => {
  setUser({ name: "Tamu", role: "Masuk sebagai Tamu" });
  showToast("Masuk sebagai Tamu");
});

logoutBtn.addEventListener("click", () => {
  setUser(null);
  showToast("Berhasil keluar");
});

// 7. Ambil Data Murni dari API
function mapApiItem(m) {
  return {
    id: m.id,
    title: m.title || m.name || "Tanpa Judul",
    category: m.vote_average >= 7 ? "rating" : "populer",
    score: Number(m.vote_average || 0).toFixed(1),
    meta: `${m.release_date || "Terbaru"} • ${Math.round(m.popularity || 0)} views`,
    image: m.backdrop_path
      ? `https://image.tmdb.org/t/p/w500${m.backdrop_path}`
      : "grid.png"
  };
}

async function loadData() {
  homeStatus.textContent = "Memuat data dari API...";
  homeStatus.style.display = "block";

  try {
    const res = await fetch(
      `https://api.themoviedb.org/3/movie/popular?api_key=${API_KEY}&language=id-ID&page=1`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (Array.isArray(data.results) && data.results.length > 0) {
      items = data.results.map(mapApiItem);
      homeStatus.style.display = "none";
      refreshAllViews();
    } else {
      items = [];
      homeStatus.textContent = "Tidak ada data yang dikembalikan oleh API.";
    }
  } catch (err) {
    items = [];
    homeStatus.textContent = `Gagal memuat data dari API (${err.message}). Pastikan koneksi internet aktif dan API key valid.`;
  }
}

setUser(currentUser);
loadData();
