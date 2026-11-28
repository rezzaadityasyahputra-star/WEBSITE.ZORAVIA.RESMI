// Konfigurasi API-Football
const API_KEY = "adcbd666d88e0aaf923a43bac679b3f2";
const API_BASE = "https://v3.football.api-sports.io";

// State Aplikasi
let allMatches = [];
let previousScoreMap = {};
let currentFilter = "all";
let currentSearch = "";
let selectedDate = formatDateISO(new Date());
let favoriteIds = JSON.parse(localStorage.getItem("haloplus_fav_matches") || "[]");
let activeTabName = "home";
let autoRefreshTimer = null;

// Pengaturan Tersimpan di Tab Profile / Pengaturan
let appSettings = JSON.parse(localStorage.getItem("haloplus_score_settings") || "null") || {
  notifications: true,
  sound: true,
  autoRefreshSec: 60,
  onlyFavNotif: false
};

function saveSettings() {
  localStorage.setItem("haloplus_score_settings", JSON.stringify(appSettings));
}

// Intro Motion: Logo halo+ lalu muncul "score" di bawah halo+
function runIntroMotion() {
  const introEl = document.getElementById("introScreen");
  if (!introEl) return;

  setTimeout(() => {
    introEl.classList.add("hide");
  }, 1650);
}

// Web Audio API untuk efek klik tombol lembut
function playTapSound() {
  if (!appSettings.sound) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!window._audioCtx) {
      window._audioCtx = new AudioCtx();
    }
    const ctx = window._audioCtx;
    if (ctx.state === "suspended") ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(280, ctx.currentTime + 0.045);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  } catch (e) {}
}

// Notifikasi Toast
function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

// Kirim Notifikasi Skor / Goal (Browser Notification + Toast)
function triggerScoreNotification(title, body) {
  if (!appSettings.notifications) return;
  showToast(`🔔 ${title} — ${body}`);

  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body });
    } catch (e) {}
  }
}

// Format Tanggal YYYY-MM-DD
function formatDateISO(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Render Strip Tanggal (Kemarin, Hari Ini, Besok, dll)
function initDateStrip() {
  const strip = document.getElementById("dateStrip");
  if (!strip) return;
  strip.innerHTML = "";

  for (let offset = -2; offset <= 3; offset++) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const iso = formatDateISO(d);

    let label = d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
    if (offset === -1) label = "Kemarin";
    if (offset === 0) label = "Hari Ini";
    if (offset === 1) label = "Besok";

    const btn = document.createElement("button");
    btn.className = `date-chip ${iso === selectedDate ? "active" : ""}`;
    btn.textContent = label;
    btn.onclick = () => {
      playTapSound();
      selectedDate = iso;
      initDateStrip();
      fetchMatches(true);
    };
    strip.appendChild(btn);
  }
}

// Navigasi Bottom Liquid Glass Sliding Pill
function switchTab(index, tabName) {
  playTapSound();
  activeTabName = tabName;

  const indicator = document.getElementById("liquidIndicator");
  if (indicator) {
    indicator.style.transform = `translateX(${index * 100}%)`;
  }

  document.querySelectorAll(".nav-item").forEach((item) => {
    item.classList.toggle("active", item.dataset.tab === tabName);
  });

  document.querySelectorAll(".tab-section").forEach((sec) => {
    sec.classList.remove("active");
  });
  const target = document.getElementById(`tab-${tabName}`);
  if (target) target.classList.add("active");

  renderAllViews();
}

// Filter Cepat Live dari Home
function filterByLiveQuick() {
  playTapSound();
  currentFilter = "live";
  document.querySelectorAll("#filterPills .glass-pill-btn[data-filter]").forEach((b) => {
    b.classList.toggle("active", b.dataset.filter === "live");
  });
  switchTab(1, "score");
}

// Deteksi Perubahan Skor untuk Notifikasi Otomatis
function detectScoreChanges(matches) {
  matches.forEach((m) => {
    const fid = m.fixture.id;
    const h = m.goals.home;
    const a = m.goals.away;
    if (h === null || a === null) return;

    const key = `${h}-${a}`;
    const prev = previousScoreMap[fid];

    if (prev && prev !== key) {
      const isFav = favoriteIds.includes(fid);
      if (!appSettings.onlyFavNotif || isFav) {
        triggerScoreNotification(
          `GOAL! ${m.teams.home.name} vs ${m.teams.away.name}`,
          `Skor berubah menjadi ${h} - ${a} (${m.fixture.status.elapsed || ""} menit)`
        );
      }
    }
    previousScoreMap[fid] = key;
  });
}

// Ambil Data Pertandingan Real-Time dari API-Football
async function fetchMatches(manual = false) {
  const statusLabel = document.getElementById("apiStatusLabel");
  const profileState = document.getElementById("profileApiState");
  const lastSyncEl = document.getElementById("lastSyncTime");

  if (manual) {
    renderSkeletons();
  }

  try {
    if (statusLabel) statusLabel.textContent = "Memuat API...";
    const res = await fetch(`${API_BASE}/fixtures?date=${selectedDate}`, {
      method: "GET",
      headers: {
        "x-apisports-key": API_KEY
      }
    });

    const json = await res.json();

    if (json.errors && Object.keys(json.errors).length > 0) {
      const errMsg = Object.values(json.errors)[0];
      if (statusLabel) statusLabel.textContent = "Limit / Info API";
      if (profileState) profileState.textContent = errMsg;
      showToast("API Info: " + errMsg);
      renderEmptyError(errMsg);
      return;
    }

    allMatches = Array.isArray(json.response) ? json.response : [];
    detectScoreChanges(allMatches);

    // Prioritaskan liga populer agar tampil paling atas mirip AiScore
    const priorityLeagues = [39, 140, 135, 78, 61, 2, 3, 274];
    allMatches.sort((a, b) => {
      const aLive = isMatchLive(a.fixture.status.short) ? 1 : 0;
      const bLive = isMatchLive(b.fixture.status.short) ? 1 : 0;
      if (aLive !== bLive) return bLive - aLive;

      const aPrio = priorityLeagues.includes(a.league.id) ? 1 : 0;
      const bPrio = priorityLeagues.includes(b.league.id) ? 1 : 0;
      if (aPrio !== bPrio) return bPrio - aPrio;

      return a.fixture.timestamp - b.fixture.timestamp;
    });

    const nowTime = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });

    if (statusLabel) statusLabel.textContent = `Live • ${allMatches.length} Laga`;
    if (profileState) profileState.textContent = "Terhubung (API-Football)";
    if (lastSyncEl) lastSyncEl.textContent = nowTime;

    if (manual) {
      showToast("Skor berhasil diperbarui!");
    }

    updateDashboardStats();
    renderAllViews();
  } catch (err) {
    if (statusLabel) statusLabel.textContent = "Gagal Memuat";
    if (profileState) profileState.textContent = "Koneksi Terputus";
    renderEmptyError("Gagal terhubung ke server API. Periksa koneksi internet Anda.");
  }
}

function isMatchLive(shortStatus) {
  return ["1H", "2H", "HT", "ET", "BT", "P", "LIVE"].includes(shortStatus);
}

function isMatchFinished(shortStatus) {
  return ["FT", "AET", "PEN"].includes(shortStatus);
}

function updateDashboardStats() {
  const liveCount = allMatches.filter((m) => isMatchLive(m.fixture.status.short)).length;
  const elTotal = document.getElementById("statTotal");
  const elLive = document.getElementById("statLive");
  const elFav = document.getElementById("statFav");
  const elProfFav = document.getElementById("profileFavCount");

  if (elTotal) elTotal.textContent = allMatches.length;
  if (elLive) elLive.textContent = liveCount;
  if (elFav) elFav.textContent = favoriteIds.length;
  if (elProfFav) elProfFav.textContent = `${favoriteIds.length} Laga`;
}

// Pengaturan: Toggle Notifikasi Skor
async function toggleNotificationSetting() {
  playTapSound();
  if (!appSettings.notifications) {
    if ("Notification" in window && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch (e) {}
    }
    appSettings.notifications = true;
    showToast("Notifikasi skor diaktifkan");
  } else {
    appSettings.notifications = false;
    showToast("Notifikasi skor dimatikan");
  }
  saveSettings();
  renderSettingsUI();
}

// Pengaturan: Filter Notifikasi (Semua vs Hanya Favorit)
function toggleOnlyFavNotif() {
  playTapSound();
  appSettings.onlyFavNotif = !appSettings.onlyFavNotif;
  saveSettings();
  showToast(appSettings.onlyFavNotif ? "Notifikasi khusus laga Favorit" : "Notifikasi semua laga aktif");
  renderSettingsUI();
}

// Pengaturan: Suara Tombol
function toggleSoundSetting() {
  appSettings.sound = !appSettings.sound;
  saveSettings();
  if (appSettings.sound) playTapSound();
  showToast(appSettings.sound ? "Suara tombol aktif" : "Suara tombol bisu");
  renderSettingsUI();
}

// Pengaturan: Interval Auto-Refresh Skor
function cycleAutoRefreshInterval() {
  playTapSound();
  const options = [30, 60, 120, 0];
  const idx = options.indexOf(appSettings.autoRefreshSec);
  appSettings.autoRefreshSec = options[(idx + 1) % options.length];
  saveSettings();
  setupAutoRefresh();
  renderSettingsUI();

  const label = appSettings.autoRefreshSec === 0 ? "Auto-Refresh mati" : `Auto-Refresh setiap ${appSettings.autoRefreshSec} detik`;
  showToast(label);
}

function setupAutoRefresh() {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer);
    autoRefreshTimer = null;
  }
  if (appSettings.autoRefreshSec > 0) {
    autoRefreshTimer = setInterval(() => {
      fetchMatches(false);
    }, appSettings.autoRefreshSec * 1000);
  }
}

// Uji Coba Notifikasi Skor
function testScoreNotification() {
  playTapSound();
  if (!appSettings.notifications) {
    showToast("Aktifkan Notifikasi dulu di Pengaturan");
    return;
  }
  triggerScoreNotification("Info Skor halo+", "Notifikasi skor & gol siap digunakan");
}

// Sinkronkan UI Pengaturan
function renderSettingsUI() {
  const notifBtn = document.getElementById("notifToggleBtn");
  const favNotifBtn = document.getElementById("favNotifToggleBtn");
  const soundBtn = document.getElementById("soundToggleBtn");
  const intervalBtn = document.getElementById("refreshIntervalBtn");

  if (notifBtn) {
    notifBtn.textContent = appSettings.notifications ? "Aktif" : "Mati";
    notifBtn.classList.toggle("active", appSettings.notifications);
  }
  if (favNotifBtn) {
    favNotifBtn.textContent = appSettings.onlyFavNotif ? "Hanya Favorit" : "Semua Laga";
    favNotifBtn.classList.toggle("active", appSettings.onlyFavNotif);
  }
  if (soundBtn) {
    soundBtn.textContent = appSettings.sound ? "Nyala" : "Mati";
    soundBtn.classList.toggle("active", appSettings.sound);
  }
  if (intervalBtn) {
    intervalBtn.textContent = appSettings.autoRefreshSec === 0 ? "Manual" : `${appSettings.autoRefreshSec} Detik`;
  }
}

// Filter Data Berdasarkan Pill & Search
function getFilteredMatches(onlyFavorites = false) {
  return allMatches.filter((item) => {
    const id = item.fixture.id;
    if (onlyFavorites && !favoriteIds.includes(id)) return false;

    const status = item.fixture.status.short;
    if (currentFilter === "live" && !isMatchLive(status)) return false;
    if (currentFilter === "finished" && !isMatchFinished(status)) return false;
    if (currentFilter === "upcoming" && (isMatchLive(status) || isMatchFinished(status))) return false;

    if (currentSearch.trim() !== "") {
      const q = currentSearch.toLowerCase();
      const home = item.teams.home.name.toLowerCase();
      const away = item.teams.away.name.toLowerCase();
      const league = item.league.name.toLowerCase();
      const country = item.league.country.toLowerCase();
      if (!home.includes(q) && !away.includes(q) && !league.includes(q) && !country.includes(q)) {
        return false;
      }
    }

    return true;
  });
}

// Kelompokkan Pertandingan per Liga (Gaya AiScore)
function groupByLeague(matches) {
  const groups = {};
  matches.forEach((m) => {
    const lid = m.league.id;
    if (!groups[lid]) {
      groups[lid] = {
        league: m.league,
        matches: []
      };
    }
    groups[lid].matches.push(m);
  });
  return Object.values(groups);
}

// Render Semua View
function renderAllViews() {
  const filtered = getFilteredMatches(false);
  const favFiltered = getFilteredMatches(true);

  renderLeagueList("homeMatchesContainer", filtered.slice(0, 18), "Tidak ada pertandingan untuk filter ini.");
  renderLeagueList("scoreMatchesContainer", filtered, "Tidak ditemukan pertandingan yang sesuai.");
  renderLeagueList("favoritMatchesContainer", favFiltered, "Belum ada pertandingan favorit. Tekan ikon bintang (★) pada daftar skor.");
  updateDashboardStats();
  renderSettingsUI();
}

function renderLeagueList(containerId, matchesList, emptyMessage) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!matchesList || matchesList.length === 0) {
    container.innerHTML = `<div class="empty-state">${emptyMessage}</div>`;
    return;
  }

  const grouped = groupByLeague(matchesList);
  container.innerHTML = grouped
    .map((grp, idx) => {
      const rowsHTML = grp.matches.map((m) => buildMatchRowHTML(m)).join("");
      const flagSrc = grp.league.flag || grp.league.logo || "";
      return `
        <div class="league-group" style="animation-delay:${Math.min(idx * 0.04, 0.3)}s">
          <div class="league-header">
            <div class="league-info">
              <img class="league-flag" src="${flagSrc}" alt="" onerror="this.style.display='none'">
              <div class="league-titles">
                <div class="league-name">${grp.league.name}</div>
                <div class="league-country">${grp.league.country}</div>
              </div>
            </div>
            <span class="league-count-pill">${grp.matches.length}</span>
          </div>
          ${rowsHTML}
        </div>
      `;
    })
    .join("");
}

function buildMatchRowHTML(m) {
  const fid = m.fixture.id;
  const short = m.fixture.status.short;
  const elapsed = m.fixture.status.elapsed;
  const live = isMatchLive(short);
  const finished = isMatchFinished(short);

  const kickoff = new Date(m.fixture.date).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit"
  });

  let statusHTML = `<span class="status-badge">${kickoff}</span><span class="sub-time">${short}</span>`;
  if (live) {
    const minText = short === "HT" ? "HT" : `${elapsed || 1}'`;
    statusHTML = `<span class="status-badge live"><span class="live-dot"></span>${minText}</span><span class="sub-time">LIVE</span>`;
  } else if (finished) {
    statusHTML = `<span class="status-badge finished">${short}</span><span class="sub-time">${kickoff}</span>`;
  }

  const homeGoals = m.goals.home !== null ? m.goals.home : "-";
  const awayGoals = m.goals.away !== null ? m.goals.away : "-";

  const homeWin = finished && m.goals.home > m.goals.away ? "winner" : "";
  const awayWin = finished && m.goals.away > m.goals.home ? "winner" : "";
  const scoreClass = live ? "score-num live-score" : "score-num";

  const isFav = favoriteIds.includes(fid);

  return `
    <div class="match-row" onclick="openMatchDetail(${fid})">
      <div class="match-time-col">
        ${statusHTML}
      </div>

      <div class="teams-col">
        <div class="team-line">
          <img class="team-logo" src="${m.teams.home.logo}" alt="" loading="lazy">
          <span class="team-name ${homeWin}">${m.teams.home.name}</span>
        </div>
        <div class="team-line">
          <img class="team-logo" src="${m.teams.away.logo}" alt="" loading="lazy">
          <span class="team-name ${awayWin}">${m.teams.away.name}</span>
        </div>
      </div>

      <div class="scores-col">
        <span class="${scoreClass}">${homeGoals}</span>
        <span class="${scoreClass}">${awayGoals}</span>
      </div>

      <button class="fav-btn ${isFav ? "saved" : ""}" onclick="toggleFavorite(event, ${fid})" aria-label="Favorit">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="${isFav ? "#022c22" : "none"}" stroke="${isFav ? "#022c22" : "#ffffff"}" stroke-width="2.2">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
      </button>
    </div>
  `;
}

function toggleFavorite(event, fixtureId) {
  event.stopPropagation();
  playTapSound();

  if (favoriteIds.includes(fixtureId)) {
    favoriteIds = favoriteIds.filter((id) => id !== fixtureId);
    showToast("Dihapus dari Favorit");
  } else {
    favoriteIds.push(fixtureId);
    showToast("Disimpan ke Favorit ★");
  }

  localStorage.setItem("haloplus_fav_matches", JSON.stringify(favoriteIds));
  renderAllViews();
}

function clearFavorites() {
  playTapSound();
  favoriteIds = [];
  localStorage.setItem("haloplus_fav_matches", "[]");
  showToast("Semua favorit dibersihkan");
  renderAllViews();
}

// Modal Detail Pertandingan
function openMatchDetail(fixtureId) {
  playTapSound();
  const match = allMatches.find((m) => m.fixture.id === fixtureId);
  if (!match) return;

  const modal = document.getElementById("matchModal");
  const content = document.getElementById("modalContent");

  const homeScore = match.goals.home ?? "-";
  const awayScore = match.goals.away ?? "-";
  const htHome = match.score?.halftime?.home ?? "-";
  const htAway = match.score?.halftime?.away ?? "-";
  const venue = match.fixture.venue?.name || "Stadion Tidak Tercatat";
  const city = match.fixture.venue?.city || "";
  const referee = match.fixture.referee || "-";

  content.innerHTML = `
    <div style="text-align:center; margin-bottom:14px;">
      <span style="background:rgba(255,255,255,0.16); padding:4px 12px; border-radius:999px; font-size:11px; font-weight:700;">
        ${match.league.name} • ${match.league.country}
      </span>
    </div>

    <div style="display:grid; grid-template-columns:1fr auto 1fr; align-items:center; gap:10px; text-align:center; margin:16px 0;">
      <div>
        <img src="${match.teams.home.logo}" style="width:48px; height:48px; object-fit:contain; margin-bottom:8px;">
        <div style="font-size:13px; font-weight:800;">${match.teams.home.name}</div>
      </div>

      <div style="background:rgba(255,255,255,0.12); border:1px solid rgba(255,255,255,0.22); border-radius:18px; padding:10px 16px;">
        <div style="font-size:24px; font-weight:800; color:#6ee7b7;">${homeScore} : ${awayScore}</div>
        <div style="font-size:11px; color:rgba(255,255,255,0.75); margin-top:2px;">${match.fixture.status.long}</div>
      </div>

      <div>
        <img src="${match.teams.away.logo}" style="width:48px; height:48px; object-fit:contain; margin-bottom:8px;">
        <div style="font-size:13px; font-weight:800;">${match.teams.away.name}</div>
      </div>
    </div>

    <div style="background:rgba(0,0,0,0.24); border-radius:16px; padding:12px 14px; font-size:12px; display:flex; flex-direction:column; gap:8px;">
      <div style="display:flex; justify-content:space-between;">
        <span style="color:rgba(255,255,255,0.65);">Skor Babak 1 (HT)</span>
        <strong>${htHome} - ${htAway}</strong>
      </div>
      <div style="display:flex; justify-content:space-between;">
        <span style="color:rgba(255,255,255,0.65);">Stadion</span>
        <strong>${venue}${city ? `, ${city}` : ""}</strong>
      </div>
      <div style="display:flex; justify-content:space-between;">
        <span style="color:rgba(255,255,255,0.65);">Wasit</span>
        <strong>${referee}</strong>
      </div>
    </div>

    <div style="margin-top:16px; text-align:center;">
      <button class="white-action-pill" style="width:100%;" onclick="closeMatchModal()">Tutup Detail</button>
    </div>
  `;

  modal.classList.add("open");
}

function closeMatchModal() {
  document.getElementById("matchModal").classList.remove("open");
}

function renderSkeletons() {
  const html = `<div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div>`;
  const h = document.getElementById("homeMatchesContainer");
  const s = document.getElementById("scoreMatchesContainer");
  if (h) h.innerHTML = html;
  if (s) s.innerHTML = html;
}

function renderEmptyError(msg) {
  const html = `<div class="empty-state">${msg}</div>`;
  const h = document.getElementById("homeMatchesContainer");
  const s = document.getElementById("scoreMatchesContainer");
  if (h) h.innerHTML = html;
  if (s) s.innerHTML = html;
}

// Event Listeners
document.addEventListener("DOMContentLoaded", () => {
  runIntroMotion();
  initDateStrip();
  renderSettingsUI();
  renderSkeletons();
  fetchMatches(false);
  setupAutoRefresh();

  // Filter Pills
  document.querySelectorAll("#filterPills .glass-pill-btn[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playTapSound();
      document.querySelectorAll("#filterPills .glass-pill-btn[data-filter]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      renderAllViews();
    });
  });

  // Refresh Button
  const refreshBtn = document.getElementById("refreshBtn");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
      playTapSound();
      fetchMatches(true);
    });
  }

  // Search Input
  const searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      currentSearch = e.target.value;
      renderAllViews();
    });
  }
});
