const SUPABASE_URL = 'https://nttsfsejwavcmkkriyaq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_qMTAYjMOjv0rJdkryqsj1w_h0xCzmd3';

const sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const DURATION_EXISTING_LOGIN_MESSAGES_SEC = 3;
const DURATION_SWITCH_ACCOUNT_SEC = 5;
const DURATION_NEW_LOGIN_SEC = 7;

const STORAGE_KEYS = {
  SESSION: 'haloplus_session_v1',
  ONBOARDED: 'haloplus_onboarded_v1',
  CUSTOM_GROUPS: 'haloplus_groups_v1',
  ACCOUNT_SLOTS: 'haloplus_account_slots_v1',
  BLOCKED_CONTACTS: 'haloplus_blocked_v1',
  HIDDEN_THREADS: 'haloplus_hidden_threads_v1',
  INTRO_LANG: 'haloplus_intro_lang'
};

const state = {
  currentTab: 0,
  isDark: false,
  animationsEnabled: true,
  isAddingSlot2: false,
  isSkeletonLoading: false,
  activeChatPartner: null,
  selectedOutsideContact: null,
  replyingToMessage: null,
  selectedMessageForDelete: null,
  pendingMedia: null,
  pendingStatusMedia: null,
  users: [],
  messages: [],
  statuses: [],
  blockedByMe: [],
  blockedMeBy: [],
  hiddenThreads: [],
  presenceMap: {},
  profile: {
    id: null,
    username: '',
    display_name: '',
    bio: 'Tersedia • Terhubung di Halo+',
    avatar_data: ''
  }
};

const htmlEl = document.documentElement;
const pagesTrack = document.getElementById('pages-track');
const liquidPill = document.getElementById('liquid-pill');
const navTabs = document.querySelectorAll('.nav-tab');
const menuDropdown = document.getElementById('menu-dropdown');
const menuDotsBtn = document.getElementById('menu-dots-btn');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const iconSun = document.getElementById('icon-sun');
const iconMoon = document.getElementById('icon-moon');
const searchInput = document.getElementById('global-search-input');
const clearSearchBtn = document.getElementById('clear-search-btn');

const defaultMenuDropdownHTML = menuDropdown ? menuDropdown.innerHTML : '';

const INTRO_LANGUAGES = {
  id: {
    pickerLabel: 'Bahasa Indonesia',
    welcome: 'Selamat datang di Halo+',
    beforePrivacy: 'Silakan baca ',
    privacy: 'Kebijakan Privasi',
    middle: ' kami. Ketuk ',
    afterQuote: ' untuk menerima ',
    terms: 'Ketentuan Layanan',
    end: ' kami.',
    cta: 'Setuju dan lanjutkan',
    privacyTitle: 'Kebijakan Privasi Halo+',
    privacyBody: 'Halo+ menyimpan data akun, pesan, dan status secara real-time untuk kelancaran komunikasi antar pengguna. Gunakan akun secara bijak dan jaga kerahasiaan kata sandimu.',
    termsTitle: 'Ketentuan Layanan Halo+',
    termsBody: 'Dengan menekan tombol setuju dan melanjutkan, kamu menyetujui penggunaan fitur pesan instan, status, dan grup di Halo+ sesuai aturan komunitas yang berlaku.'
  },
  ms: {
    pickerLabel: 'Bahasa Malaysia',
    welcome: 'Selamat datang ke Halo+',
    beforePrivacy: 'Sila baca ',
    privacy: 'Dasar Privasi',
    middle: ' kami. Ketik ',
    afterQuote: ' untuk menerima ',
    terms: 'Syarat Perkhidmatan',
    end: ' kami.',
    cta: 'Setuju dan teruskan',
    privacyTitle: 'Dasar Privasi Halo+',
    privacyBody: 'Halo+ menyimpan data akaun, mesej, dan status secara masa nyata untuk kelancaran komunikasi sesama pengguna. Gunakan akaun dengan bijak dan jaga kerahsiaan kata laluan anda.',
    termsTitle: 'Syarat Perkhidmatan Halo+',
    termsBody: 'Dengan menekan butang setuju dan teruskan, anda bersetuju menggunakan ciri pemesejan segera, status, dan kumpulan di Halo+ mengikut peraturan komuniti yang ditetapkan.'
  },
  en: {
    pickerLabel: 'English',
    welcome: 'Welcome to Halo+',
    beforePrivacy: 'Read our ',
    privacy: 'Privacy Policy',
    middle: '. Tap ',
    afterQuote: ' to accept the ',
    terms: 'Terms of Service',
    end: '.',
    cta: 'Agree and continue',
    privacyTitle: 'Halo+ Privacy Policy',
    privacyBody: 'Halo+ stores account data, messages, and statuses in real time to keep communication smooth across users. Please use your account responsibly and keep your password safe.',
    termsTitle: 'Halo+ Terms of Service',
    termsBody: 'By tapping agree and continue, you agree to use Halo+ instant messaging, status, and group features in accordance with applicable community guidelines.'
  }
};

let currentIntroLang = localStorage.getItem(STORAGE_KEYS.INTRO_LANG) || 'id';

function applyIntroLanguage(langCode) {
  const dict = INTRO_LANGUAGES[langCode] || INTRO_LANGUAGES.id;
  currentIntroLang = INTRO_LANGUAGES[langCode] ? langCode : 'id';
  localStorage.setItem(STORAGE_KEYS.INTRO_LANG, currentIntroLang);

  const labelEl = document.getElementById('intro-lang-label');
  const titleEl = document.getElementById('intro-welcome-title');
  const legalEl = document.getElementById('intro-legal-text');
  const agreeBtn = document.getElementById('intro-agree-btn');

  if (labelEl) labelEl.textContent = dict.pickerLabel;
  if (titleEl) titleEl.textContent = dict.welcome;
  if (agreeBtn) agreeBtn.textContent = dict.cta;

  if (legalEl) {
    legalEl.innerHTML =
      `${escapeHTML(dict.beforePrivacy)}` +
      `<button type="button" onclick="openIntroLegalModal('privacy')" class="font-semibold text-blue-600 dark:text-sky-400 hover:underline">${escapeHTML(dict.privacy)}</button>` +
      `${escapeHTML(dict.middle)}` +
      `<span class="font-semibold text-slate-700 dark:text-slate-200">"${escapeHTML(dict.cta)}"</span>` +
      `${escapeHTML(dict.afterQuote)}` +
      `<button type="button" onclick="openIntroLegalModal('terms')" class="font-semibold text-blue-600 dark:text-sky-400 hover:underline">${escapeHTML(dict.terms)}</button>` +
      `${escapeHTML(dict.end)}`;
  }

  ['id', 'ms', 'en'].forEach(code => {
    const chk = document.getElementById(`lang-check-${code}`);
    if (chk) {
      if (code === currentIntroLang) chk.classList.remove('hidden');
      else chk.classList.add('hidden');
    }
  });
}

function toggleIntroLangMenu(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('intro-lang-menu');
  if (!menu) return;
  menu.classList.toggle('hidden');
}

function selectIntroLanguage(langCode) {
  applyIntroLanguage(langCode);
  const menu = document.getElementById('intro-lang-menu');
  if (menu) menu.classList.add('hidden');
}

function openIntroLegalModal(type) {
  const dict = INTRO_LANGUAGES[currentIntroLang] || INTRO_LANGUAGES.id;
  if (type === 'privacy') {
    openModal(dict.privacyTitle, `
      <p class="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
        ${escapeHTML(dict.privacyBody)}
      </p>
    `);
  } else {
    openModal(dict.termsTitle, `
      <p class="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
        ${escapeHTML(dict.termsBody)}
      </p>
    `);
  }
}

document.addEventListener('click', (e) => {
  const menu = document.getElementById('intro-lang-menu');
  const btn = document.getElementById('intro-lang-btn');
  if (menu && !menu.classList.contains('hidden')) {
    if (!menu.contains(e.target) && (!btn || !btn.contains(e.target))) {
      menu.classList.add('hidden');
    }
  }
});

let messageSkeletonTimer = null;
let switchAccountSkeletonTimer = null;

function runChatSkeletonDuration(seconds, labelText, onDone) {
  clearInterval(messageSkeletonTimer);
  const skelEl = document.getElementById('chat-skeleton-loader');
  const labelEl = document.getElementById('chat-skeleton-label');
  const timerEl = document.getElementById('chat-skeleton-timer');
  const emptyEl = document.getElementById('empty-chat-state');
  const listEl = document.getElementById('chat-list-container');

  state.isSkeletonLoading = true;
  if (emptyEl) emptyEl.classList.add('hidden');
  if (listEl) listEl.classList.add('hidden');
  if (skelEl) skelEl.classList.remove('hidden');
  if (labelEl) labelEl.textContent = labelText;

  let remaining = seconds;
  if (timerEl) timerEl.textContent = `${remaining}d`;

  messageSkeletonTimer = setInterval(() => {
    remaining -= 1;
    if (timerEl) timerEl.textContent = `${Math.max(0, remaining)}d`;
    if (remaining <= 0) {
      clearInterval(messageSkeletonTimer);
      state.isSkeletonLoading = false;
      if (skelEl) skelEl.classList.add('hidden');
      if (typeof onDone === 'function') onDone();
      renderChatList(searchInput.value.trim().toLowerCase());
    }
  }, 1000);
}

function showAccountSwitchShimmerModal(targetName, seconds = DURATION_SWITCH_ACCOUNT_SEC, onComplete) {
  clearInterval(switchAccountSkeletonTimer);
  openModal('Mengalihkan Akun', `
    <div class="space-y-3 py-1">
      <div class="flex items-center justify-between text-[12px] font-semibold">
        <span class="text-blue-600 dark:text-sky-400">Beralih ke ${escapeHTML(targetName)}...</span>
        <span id="switch-acc-countdown" class="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-sky-300 font-bold">${seconds}d</span>
      </div>

      <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 space-y-2.5">
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-full shimmer-box shrink-0"></div>
          <div class="flex-1 space-y-2">
            <div class="h-3 w-3/5 rounded-full shimmer-box"></div>
            <div class="h-2.5 w-2/5 rounded-full shimmer-box"></div>
          </div>
        </div>
        <div class="h-9 w-full rounded-xl shimmer-box"></div>
        <div class="h-9 w-4/5 rounded-xl shimmer-box"></div>
      </div>

      <div class="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div id="switch-acc-bar" class="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-300" style="width: 0%;"></div>
      </div>
    </div>
  `);

  let elapsed = 0;
  const barEl = document.getElementById('switch-acc-bar');
  const countEl = document.getElementById('switch-acc-countdown');

  switchAccountSkeletonTimer = setInterval(() => {
    elapsed += 1;
    const pct = Math.min(100, Math.round((elapsed / seconds) * 100));
    const rem = Math.max(0, seconds - elapsed);
    if (barEl) barEl.style.width = `${pct}%`;
    if (countEl) countEl.textContent = `${rem}d`;

    if (elapsed >= seconds) {
      clearInterval(switchAccountSkeletonTimer);
      closeModal();
      if (typeof onComplete === 'function') onComplete();
    }
  }, 1000);
}

(function injectDynamicChatStyles() {
  if (document.getElementById('haloplus-dynamic-chat-styles')) return;
  const st = document.createElement('style');
  st.id = 'haloplus-dynamic-chat-styles';
  st.textContent = `
    .halo-bubble-btn {
      transition: transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.24s ease, filter 0.2s ease;
      will-change: transform;
    }
    .halo-bubble-btn:hover {
      transform: translateY(-3px) scale(1.04);
    }
    .halo-bubble-btn:active {
      transform: scale(0.91);
    }
    .halo-pill-btn {
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease, filter 0.2s ease;
      will-change: transform;
    }
    .halo-pill-btn:hover {
      transform: translateY(-2px);
      filter: brightness(1.04);
    }
    .halo-pill-btn:active {
      transform: scale(0.96);
    }
    .chat-swipe-row {
      position: relative;
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease;
      user-select: none;
      -webkit-user-select: none;
    }
    .chat-bubble-selected {
      outline: 2.5px solid #ef4444;
      box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.22);
    }
    .outside-contact-selected {
      outline: 2px solid #ef4444;
      background-color: rgba(254, 226, 226, 0.5) !important;
      transform: scale(0.99);
    }
    #room-trash-btn {
      position: fixed;
      top: 12px;
      right: 12px;
      z-index: 9999;
      box-shadow: 0 8px 20px rgba(225, 29, 72, 0.35);
    }
    @keyframes flyUpDelete {
      0% {
        opacity: 1;
        transform: translateY(0) scale(1);
        max-height: 260px;
      }
      65% {
        opacity: 0.45;
        transform: translateY(-48px) scale(0.94);
      }
      100% {
        opacity: 0;
        transform: translateY(-90px) scale(0.85);
        max-height: 0;
        margin: 0;
        padding: 0;
      }
    }
    .msg-deleting-up {
      animation: flyUpDelete 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
      overflow: hidden;
      pointer-events: none;
    }
    @keyframes contactVanishMotion {
      0% {
        opacity: 1;
        transform: translateX(0) scale(1);
      }
      50% {
        opacity: 0.4;
        transform: translateX(28px) scale(0.96);
      }
      100% {
        opacity: 0;
        transform: translateX(64px) scale(0.9);
      }
    }
    .contact-vanish-motion {
      animation: contactVanishMotion 0.36s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
      pointer-events: none;
    }
    @keyframes blockBadgePop {
      0% {
        opacity: 0;
        transform: scale(0.35) rotate(-28deg);
      }
      65% {
        opacity: 1;
        transform: scale(1.24) rotate(8deg);
      }
      100% {
        opacity: 1;
        transform: scale(1) rotate(0deg);
      }
    }
    .block-icon-anim {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      animation: blockBadgePop 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    @keyframes centerBlockMotion {
      0% {
        opacity: 0;
        transform: scale(0.82) translateY(18px);
      }
      65% {
        opacity: 1;
        transform: scale(1.03) translateY(-3px);
      }
      100% {
        opacity: 1;
        transform: scale(1) translateY(0);
      }
    }
    .center-blocked-card-anim {
      animation: centerBlockMotion 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    @keyframes statusPulseDot {
      0%, 100% {
        transform: scale(1);
        opacity: 1;
      }
      50% {
        transform: scale(1.35);
        opacity: 0.65;
      }
    }
    .online-pulse-dot {
      animation: statusPulseDot 1.6s ease-in-out infinite;
    }
  `;
  document.head.appendChild(st);
})();

document.addEventListener('click', function (e) {
  const target = e.target.closest('.ripple-btn');
  if (!target || !state.animationsEnabled) return;

  const circle = document.createElement('span');
  const diameter = Math.max(target.clientWidth, target.clientHeight);
  const radius = diameter / 2;
  const rect = target.getBoundingClientRect();

  circle.style.width = circle.style.height = `${diameter}px`;
  circle.style.left = `${e.clientX - rect.left - radius}px`;
  circle.style.top = `${e.clientY - rect.top - radius}px`;
  circle.classList.add('ripple-circle');

  if (!target.classList.contains('btn-green-primary')) {
    circle.classList.add('ripple-circle-subtle');
  }

  const existing = target.querySelector('.ripple-circle');
  if (existing) existing.remove();

  target.appendChild(circle);
  setTimeout(() => circle.remove(), 600);
});

function toggleTheme() {
  state.isDark = !state.isDark;
  const feat2Label = document.getElementById('feat-2-label');
  if (state.isDark) {
    htmlEl.classList.add('dark');
    iconSun.classList.remove('hidden');
    iconMoon.classList.add('hidden');
    if (feat2Label) feat2Label.textContent = 'Dark Mode';
    showToast('Mode Gelap diaktifkan', 'info');
  } else {
    htmlEl.classList.remove('dark');
    iconSun.classList.add('hidden');
    iconMoon.classList.remove('hidden');
    if (feat2Label) feat2Label.textContent = 'Light Mode';
    showToast('Mode Terang diaktifkan', 'info');
  }
}
themeToggleBtn.addEventListener('click', toggleTheme);

function toggleAnimations() {
  state.animationsEnabled = !state.animationsEnabled;
  const knob = document.getElementById('anim-knob');
  const sw = document.getElementById('anim-switch');
  const feat1Label = document.getElementById('feat-1-label');

  if (state.animationsEnabled) {
    document.body.classList.remove('reduce-motion');
    if (sw) {
      sw.classList.remove('bg-slate-300');
      sw.classList.add('bg-emerald-600');
    }
    if (knob) knob.classList.add('translate-x-5');
    if (feat1Label) feat1Label.textContent = 'Animasi ON';
    showToast('Semua efek animasi & motion aktif', 'success');
  } else {
    document.body.classList.add('reduce-motion');
    if (sw) {
      sw.classList.remove('bg-emerald-600');
      sw.classList.add('bg-slate-300');
    }
    if (knob) knob.classList.remove('translate-x-5');
    if (feat1Label) feat1Label.textContent = 'Animasi OFF';
    showToast('Animasi dikurangi', 'info');
  }
}

function closeDropdown() {
  menuDropdown.classList.remove('dropdown-visible');
  menuDropdown.classList.add('dropdown-hidden');
}

function renderDropdownContent() {
  if (!menuDropdown) return;
  if (state.selectedOutsideContact) {
    const target = state.selectedOutsideContact;
    const alreadyBlocked = isContactBlockedByMe(target);
    menuDropdown.innerHTML = `
      <div class="px-3.5 py-2 border-b border-slate-100 dark:border-slate-700/80 text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 truncate">
        Aksi Kontak: ${escapeHTML(target)}
      </div>
      <button type="button" onclick="closeDropdown(); toggleBlockContact('${escapeHTML(target)}');"
        class="w-full text-left px-3.5 py-2.5 text-[13px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center gap-2 transition-all">
        <span>🚫</span>
        <span>${alreadyBlocked ? 'Buka Blokir Kontak' : 'Blokir Kontak'}</span>
      </button>
      <button type="button" onclick="closeDropdown(); hideContactThread('${escapeHTML(target)}');"
        class="w-full text-left px-3.5 py-2.5 text-[13px] font-bold text-slate-700 dark:text-slate-200 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center gap-2 transition-all">
        <span>🗑️</span>
        <span>Hapus Pesan</span>
      </button>
      <button type="button" onclick="closeDropdown(); clearOutsideContactSelection();"
        class="w-full text-left px-3.5 py-2 text-[12px] font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 border-t border-slate-100 dark:border-slate-700/80 transition-all">
        Batal Pilih
      </button>
    `;
  } else {
    menuDropdown.innerHTML = defaultMenuDropdownHTML;
  }
}

function syncMenuDotsButtonState() {
  if (!menuDotsBtn) return;
  if (state.selectedOutsideContact) {
    menuDotsBtn.classList.add('ring-2', 'ring-rose-500', 'bg-rose-600', 'text-white');
    menuDotsBtn.setAttribute('title', `Menu Aksi: ${state.selectedOutsideContact}`);
  } else {
    menuDotsBtn.classList.remove('ring-2', 'ring-rose-500', 'bg-rose-600', 'text-white');
    menuDotsBtn.setAttribute('title', 'Menu');
  }
  renderDropdownContent();
}

menuDotsBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  renderDropdownContent();
  const isHidden = menuDropdown.classList.contains('dropdown-hidden');
  if (isHidden) {
    menuDropdown.classList.remove('dropdown-hidden');
    menuDropdown.classList.add('dropdown-visible');
  } else {
    closeDropdown();
  }
});

document.addEventListener('click', (e) => {
  if (!menuDropdown.contains(e.target) && !menuDotsBtn.contains(e.target)) {
    closeDropdown();
  }
  if (!e.target.closest('.outside-contact-card') && !menuDropdown.contains(e.target) && !menuDotsBtn.contains(e.target)) {
    if (state.selectedOutsideContact) {
      clearOutsideContactSelection();
    }
  }
});

function switchTab(index) {
  state.currentTab = index;
  clearOutsideContactSelection();
  pagesTrack.style.transform = `translateX(-${index * 25}%)`;
  liquidPill.style.transform = `translateX(${index * 100}%)`;

  navTabs.forEach((tab, idx) => {
    const svg = tab.querySelector('svg');
    if (idx === index) {
      tab.classList.remove('text-slate-500', 'dark:text-slate-400', 'font-medium');
      tab.classList.add('text-blue-600', 'dark:text-sky-400', 'font-semibold');
      if (svg) svg.style.transform = 'scale(1.12) translateY(-1px)';
    } else {
      tab.classList.remove('text-blue-600', 'dark:text-sky-400', 'font-semibold');
      tab.classList.add('text-slate-500', 'dark:text-slate-400', 'font-medium');
      if (svg) svg.style.transform = 'scale(1) translateY(0)';
    }
  });
}

searchInput.addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase();
  if (q.length > 0) {
    clearSearchBtn.classList.remove('hidden');
  } else {
    clearSearchBtn.classList.add('hidden');
  }
  renderChatList(q);
});

function clearSearch() {
  searchInput.value = '';
  clearSearchBtn.classList.add('hidden');
  renderChatList('');
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');

  const badgeColor = type === 'success'
    ? 'bg-emerald-600 text-white'
    : 'bg-blue-600 text-white';

  toast.className = 'pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/95 dark:bg-slate-800/95 backdrop-blur-md shadow-xl border border-slate-100 dark:border-slate-700 text-[13px] font-medium text-slate-800 dark:text-slate-100 animate-enter';
  toast.innerHTML = `
    <span class="w-5 h-5 rounded-full ${badgeColor} flex items-center justify-center shrink-0 text-[11px] font-bold">✓</span>
    <span class="flex-1">${escapeHTML(message)}</span>
  `;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-8px)';
    toast.style.transition = 'all 0.25s ease';
    setTimeout(() => toast.remove(), 260);
  }, 2400);
}

function openModal(title, bodyHTML) {
  closeDropdown();
  const modal = document.getElementById('custom-modal');
  const card = document.getElementById('modal-card');
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHTML;

  modal.classList.remove('hidden');
  requestAnimationFrame(() => {
    modal.classList.remove('opacity-0');
    card.classList.remove('scale-95', 'opacity-0');
    card.classList.add('scale-100', 'opacity-100');
  });
}

function closeModal() {
  clearInterval(switchAccountSkeletonTimer);
  const modal = document.getElementById('custom-modal');
  const card = document.getElementById('modal-card');
  modal.classList.add('opacity-0');
  card.classList.remove('scale-100', 'opacity-100');
  card.classList.add('scale-95', 'opacity-0');
  setTimeout(() => modal.classList.add('hidden'), 240);
}

document.getElementById('custom-modal').addEventListener('click', (e) => {
  if (e.target.id === 'custom-modal') closeModal();
});

function escapeHTML(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getInitials(name = 'HP') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'HP';
  return parts.map(p => p[0]).join('').substring(0, 2).toUpperCase();
}

function renderAvatarHTML(name, avatarData, sizeClass = 'w-11 h-11 text-sm') {
  if (avatarData) {
    return `<img src="${avatarData}" alt="${escapeHTML(name)}" class="${sizeClass} rounded-full object-cover shrink-0" />`;
  }
  return `<div class="${sizeClass} rounded-full bg-blue-600 text-white font-bold flex items-center justify-center shrink-0">${getInitials(name)}</div>`;
}

const BLOCK_PREFIX = '[[HALO_BLOCK_STATE:';
const PRESENCE_PREFIX = '[[HALO_PRESENCE:';

function loadBlockedMapFromLocal() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.BLOCKED_CONTACTS) || '{}');
    const myName = getMyName();
    state.blockedByMe = Array.isArray(raw[myName]) ? raw[myName] : [];
  } catch (_) {
    state.blockedByMe = [];
  }
}

function saveBlockedMapToLocal() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.BLOCKED_CONTACTS) || '{}');
    const myName = getMyName();
    raw[myName] = state.blockedByMe;
    localStorage.setItem(STORAGE_KEYS.BLOCKED_CONTACTS, JSON.stringify(raw));
  } catch (_) {}
}

function loadHiddenThreadsFromLocal() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.HIDDEN_THREADS) || '{}');
    const myName = getMyName();
    state.hiddenThreads = Array.isArray(raw[myName]) ? raw[myName] : [];
  } catch (_) {
    state.hiddenThreads = [];
  }
}

function saveHiddenThreadsToLocal() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.HIDDEN_THREADS) || '{}');
    const myName = getMyName();
    raw[myName] = state.hiddenThreads;
    localStorage.setItem(STORAGE_KEYS.HIDDEN_THREADS, JSON.stringify(raw));
  } catch (_) {}
}

function syncBlockAndPresenceFromMessages() {
  const myName = getMyName();
  const byMeSet = new Set(state.blockedByMe);
  const meBlockedBySet = new Set();
  const presence = {};

  state.messages.forEach(m => {
    const msgTimeMs = m.created_at ? new Date(m.created_at).getTime() : Date.now();
    if (m.sender_name && m.msg_type !== 'system_block' && m.msg_type !== 'system_presence') {
      if (!presence[m.sender_name] || msgTimeMs > presence[m.sender_name]) {
        presence[m.sender_name] = msgTimeMs;
      }
    }

    if (m.msg_type === 'system_presence' && typeof m.content === 'string' && m.content.startsWith(PRESENCE_PREFIX)) {
      const endIdx = m.content.indexOf(']]');
      if (endIdx !== -1) {
        try {
          const payload = JSON.parse(m.content.slice(PRESENCE_PREFIX.length, endIdx));
          const ts = Number(payload.ts) || msgTimeMs;
          if (!presence[m.sender_name] || ts > presence[m.sender_name]) {
            presence[m.sender_name] = ts;
          }
        } catch (_) {}
      }
    }

    if (m.msg_type === 'system_block' && typeof m.content === 'string' && m.content.startsWith(BLOCK_PREFIX)) {
      const endIdx = m.content.indexOf(']]');
      if (endIdx !== -1) {
        try {
          const payload = JSON.parse(m.content.slice(BLOCK_PREFIX.length, endIdx));
          const sender = String(m.sender_name || '').trim();
          const receiver = String(m.receiver_name || '').trim();
          const target = String(payload.target || '').trim();

          if (sender === myName && target) {
            if (payload.blocked) byMeSet.add(target);
            else byMeSet.delete(target);
          } else if (target === myName || receiver === myName) {
            if (payload.blocked) meBlockedBySet.add(sender);
            else meBlockedBySet.delete(sender);
          }
        } catch (_) {}
      }
    }
  });

  state.blockedByMe = Array.from(byMeSet);
  state.blockedMeBy = Array.from(meBlockedBySet);
  state.presenceMap = presence;
  saveBlockedMapToLocal();
}

function isContactBlockedByMe(partnerName) {
  return state.blockedByMe.includes(partnerName);
}

function isBlockedByPartner(partnerName) {
  return state.blockedMeBy.includes(partnerName);
}

function renderBlockedBadgeHTML(anim = true) {
  const animCls = anim && state.animationsEnabled ? 'block-icon-anim' : '';
  return `<span class="${animCls} inline-flex items-center justify-center px-1.5 py-0.5 ml-1 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 text-[10.5px] font-bold" title="Diblokir">🚫</span>`;
}

async function broadcastOnlinePresence() {
  const myName = getMyName();
  if (!myName || myName === 'Saya') return;
  const nowMs = Date.now();
  state.presenceMap[myName] = nowMs;

  try {
    await sbClient.from('halo_messages').insert([{
      sender_name: myName,
      receiver_name: 'SYSTEM_PRESENCE',
      msg_type: 'system_presence',
      content: `${PRESENCE_PREFIX}${JSON.stringify({ ts: nowMs })}]`,
      is_read: true
    }]);
  } catch (_) {}
}

function getPartnerPresenceStatus(partnerName) {
  if (isBlockedByPartner(partnerName) || isContactBlockedByMe(partnerName)) {
    return { text: 'Terblokir', isOnline: false, isBlocked: true };
  }

  const lastMs = state.presenceMap[partnerName];
  if (!lastMs) {
    return { text: 'Terakhir dilihat 24 menit lalu', isOnline: false, isBlocked: false };
  }

  const diffMins = Math.floor((Date.now() - lastMs) / 60000);
  if (diffMins <= 2) {
    return { text: 'Online', isOnline: true, isBlocked: false };
  }
  if (diffMins < 60) {
    return { text: `Terakhir dilihat ${diffMins} menit lalu`, isOnline: false, isBlocked: false };
  }
  const clockStr = new Date(lastMs).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  return { text: `Terakhir dilihat pukul ${clockStr}`, isOnline: false, isBlocked: false };
}

function updateRoomPresenceHeader() {
  if (!state.activeChatPartner) return;
  const partnerName = state.activeChatPartner.name;
  const info = getPartnerPresenceStatus(partnerName);

  const subEl = document.getElementById('room-contact-status');
  if (subEl) {
    if (info.isBlocked) {
      subEl.innerHTML = `<span class="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold"><span>🚫</span><span>Terblokir</span></span>`;
    } else if (info.isOnline) {
      subEl.innerHTML = `<span class="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold"><span class="w-2 h-2 rounded-full bg-emerald-500 online-pulse-dot"></span><span>Online</span></span>`;
    } else {
      subEl.innerHTML = `<span class="text-slate-500 dark:text-slate-400 font-medium">${escapeHTML(info.text)}</span>`;
    }
  }
}

let introTimer = null;
let loadingInterval = null;

function initOnboardingFlow() {
  const savedSession = localStorage.getItem(STORAGE_KEYS.SESSION);
  const isOnboarded = localStorage.getItem(STORAGE_KEYS.ONBOARDED) === 'true';
  const overlay = document.getElementById('onboarding-overlay');

  if (savedSession && isOnboarded) {
    try {
      const parsed = JSON.parse(savedSession);
      state.profile = { ...state.profile, ...parsed };
      loadBlockedMapFromLocal();
      loadHiddenThreadsFromLocal();
      saveActiveToSlot1(state.profile);
      overlay.classList.add('hidden');
      syncProfileUI();
      startSupabaseRealtimeAndLoad({
        chatSkeletonSec: DURATION_EXISTING_LOGIN_MESSAGES_SEC,
        chatSkeletonLabel: 'Memuat pesan akun yang sudah login...'
      });
      return;
    } catch (_) {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    }
  }

  clearTimeout(introTimer);
  applyIntroLanguage(currentIntroLang);
  overlay.classList.remove('hidden');
  document.getElementById('step-intro').classList.remove('hidden');
  document.getElementById('step-auth').classList.add('hidden');
  document.getElementById('step-profile-setup').classList.add('hidden');
  document.getElementById('step-loading').classList.add('hidden');
}

function showAuthStep(fromSlot2 = false) {
  clearTimeout(introTimer);
  state.isAddingSlot2 = Boolean(fromSlot2);
  document.getElementById('onboarding-overlay').classList.remove('hidden');
  document.getElementById('onboarding-overlay').classList.remove('opacity-0');
  document.getElementById('step-intro').classList.add('hidden');
  document.getElementById('step-profile-setup').classList.add('hidden');
  document.getElementById('step-loading').classList.add('hidden');
  document.getElementById('step-auth').classList.remove('hidden');

  const cancelBtn = document.getElementById('cancel-slot2-login-btn');
  if (cancelBtn) {
    if (state.isAddingSlot2) cancelBtn.classList.remove('hidden');
    else cancelBtn.classList.add('hidden');
  }

  setAuthMode('login');
}

function cancelSlot2Login() {
  state.isAddingSlot2 = false;
  document.getElementById('onboarding-overlay').classList.add('hidden');
}

function setAuthMode(mode) {
  const loginForm = document.getElementById('login-form');
  const regForm = document.getElementById('register-form');
  const tabLogin = document.getElementById('tab-login-mode');
  const tabReg = document.getElementById('tab-register-mode');
  const heading = document.getElementById('auth-heading');
  const subheading = document.getElementById('auth-subheading');

  document.getElementById('auth-error-msg').classList.add('hidden');
  document.getElementById('reg-error-msg').classList.add('hidden');

  if (mode === 'login') {
    loginForm.classList.remove('hidden');
    regForm.classList.add('hidden');
    tabLogin.className = 'py-2 rounded-xl text-[13px] font-bold bg-white dark:bg-slate-900 text-blue-600 dark:text-sky-400 shadow-sm transition-all';
    tabReg.className = 'py-2 rounded-xl text-[13px] font-semibold text-slate-500 dark:text-slate-400 transition-all';
    heading.textContent = state.isAddingSlot2 ? 'Login Akun Slot 2' : 'Masuk ke Halo+';
    subheading.textContent = 'Gunakan nama dan password akunmu';
  } else {
    loginForm.classList.add('hidden');
    regForm.classList.remove('hidden');
    tabReg.className = 'py-2 rounded-xl text-[13px] font-bold bg-white dark:bg-slate-900 text-blue-600 dark:text-sky-400 shadow-sm transition-all';
    tabLogin.className = 'py-2 rounded-xl text-[13px] font-semibold text-slate-500 dark:text-slate-400 transition-all';
    heading.textContent = 'Buat Akun Halo+';
    subheading.textContent = 'Isi nama, password, dan konfirmasi password';
  }
}

function finalizeAuthenticatedUser(userData) {
  const accObj = {
    id: userData.id,
    username: userData.username,
    display_name: userData.display_name || userData.username,
    bio: userData.bio || 'Tersedia • Terhubung di Halo+',
    avatar_data: userData.avatar_data || ''
  };

  if (state.isAddingSlot2) {
    const slots = getAccountSlots();
    if (!slots.slot1 && state.profile.username) {
      slots.slot1 = { ...state.profile };
    }
    slots.slot2 = accObj;
    setAccountSlots(slots);
    state.isAddingSlot2 = false;
    state.profile = accObj;
    loadBlockedMapFromLocal();
    loadHiddenThreadsFromLocal();
    syncBlockAndPresenceFromMessages();
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(accObj));
    localStorage.setItem(STORAGE_KEYS.ONBOARDED, 'true');
    document.getElementById('onboarding-overlay').classList.add('hidden');
    syncProfileUI();
    switchTab(0);
    runChatSkeletonDuration(DURATION_SWITCH_ACCOUNT_SEC, `Memuat pesan akun ${accObj.display_name}...`, () => {
      broadcastOnlinePresence();
      showToast(`Akun Slot 2 (${accObj.display_name}) ditambahkan & aktif!`, 'success');
    });
    return;
  }

  state.profile = accObj;
  loadBlockedMapFromLocal();
  loadHiddenThreadsFromLocal();
  syncBlockAndPresenceFromMessages();
  saveActiveToSlot1(accObj);
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(accObj));
  showStep2ProfileSetup();
}

async function handleLoginSubmit(e) {
  e.preventDefault();
  const nameInput = document.getElementById('login-name').value.trim();
  const passInput = document.getElementById('login-password').value;
  const errEl = document.getElementById('auth-error-msg');
  errEl.classList.add('hidden');

  try {
    const { data, error } = await sbClient
      .from('halo_users')
      .select('*')
      .ilike('username', nameInput)
      .maybeSingle();

    if (error) throw error;
    if (!data || data.password_hash !== passInput) {
      errEl.textContent = 'Nama atau password tidak sesuai. Jika belum punya akun, pilih Buat Akun.';
      errEl.classList.remove('hidden');
      return;
    }

    finalizeAuthenticatedUser(data);
  } catch (err) {
    errEl.textContent = `Gagal login: ${err.message || 'Periksa koneksi Supabase'}`;
    errEl.classList.remove('hidden');
  }
}

async function handleRegisterSubmit(e) {
  e.preventDefault();
  const nameInput = document.getElementById('reg-name').value.trim();
  const passInput = document.getElementById('reg-password').value;
  const confirmInput = document.getElementById('reg-confirm-password').value;
  const errEl = document.getElementById('reg-error-msg');
  errEl.classList.add('hidden');

  if (passInput !== confirmInput) {
    errEl.textContent = 'Password dan konfirmasi password tidak sama.';
    errEl.classList.remove('hidden');
    return;
  }

  try {
    const { data: existing, error: checkErr } = await sbClient
      .from('halo_users')
      .select('id')
      .ilike('username', nameInput)
      .maybeSingle();

    if (checkErr) throw checkErr;

    if (existing) {
      errEl.textContent = 'Nama akun sudah terdaftar. Silakan gunakan nama lain atau login.';
      errEl.classList.remove('hidden');
      return;
    }

    const { data, error } = await sbClient
      .from('halo_users')
      .insert([{
        username: nameInput,
        password_hash: passInput,
        display_name: nameInput,
        bio: 'Tersedia • Terhubung di Halo+',
        avatar_data: ''
      }])
      .select()
      .single();

    if (error) throw error;

    finalizeAuthenticatedUser(data);
  } catch (err) {
    errEl.textContent = `Gagal membuat akun: ${err.message || 'Coba lagi'}`;
    errEl.classList.remove('hidden');
  }
}

function showStep2ProfileSetup() {
  document.getElementById('step-auth').classList.add('hidden');
  document.getElementById('step-profile-setup').classList.remove('hidden');

  const nameInput = document.getElementById('setup-display-name');
  nameInput.value = state.profile.display_name || state.profile.username || '';

  const previewImg = document.getElementById('setup-avatar-preview');
  const initialsEl = document.getElementById('setup-avatar-initials');

  if (state.profile.avatar_data) {
    previewImg.src = state.profile.avatar_data;
    previewImg.classList.remove('hidden');
    initialsEl.classList.add('hidden');
  } else {
    previewImg.classList.add('hidden');
    initialsEl.classList.remove('hidden');
    initialsEl.textContent = getInitials(nameInput.value);
  }

  nameInput.oninput = () => {
    if (!state.profile.avatar_data) {
      initialsEl.textContent = getInitials(nameInput.value);
    }
  };
}

function handleSetupAvatarChange(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    state.profile.avatar_data = reader.result;
    const previewImg = document.getElementById('setup-avatar-preview');
    const initialsEl = document.getElementById('setup-avatar-initials');
    previewImg.src = reader.result;
    previewImg.classList.remove('hidden');
    initialsEl.classList.add('hidden');
  };
  reader.readAsDataURL(file);
}

async function completeStep2ToStep3() {
  const newName = document.getElementById('setup-display-name').value.trim();
  if (!newName) {
    showToast('Silakan masukkan nama terlebih dahulu', 'info');
    return;
  }

  state.profile.display_name = newName;
  saveActiveToSlot1(state.profile);
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(state.profile));

  if (state.profile.id) {
    await sbClient
      .from('halo_users')
      .update({
        display_name: state.profile.display_name,
        avatar_data: state.profile.avatar_data
      })
      .eq('id', state.profile.id);
  }

  showStep3LoadingNewLogin7Seconds();
}

function showStep3LoadingNewLogin7Seconds() {
  document.getElementById('step-profile-setup').classList.add('hidden');
  document.getElementById('step-loading').classList.remove('hidden');

  const totalSeconds = DURATION_NEW_LOGIN_SEC;
  let elapsed = 0;
  const bar = document.getElementById('loading-progress-bar');
  const label = document.getElementById('loading-percent-label');
  const statusText = document.getElementById('loading-status-text');

  startSupabaseRealtimeAndLoad({ skipSkeleton: true });

  clearInterval(loadingInterval);
  loadingInterval = setInterval(() => {
    elapsed += 1;
    const pct = Math.min(100, Math.round((elapsed / totalSeconds) * 100));
    const remaining = Math.max(0, totalSeconds - elapsed);

    bar.style.width = `${pct}%`;
    label.textContent = `${pct}% • ${remaining}d`;

    if (elapsed < 3) {
      statusText.textContent = 'Menghubungkan akun baru ke Supabase...';
    } else if (elapsed < 6) {
      statusText.textContent = 'Menyiapkan ruang chat, kontak & status...';
    } else {
      statusText.textContent = 'Menyelesaikan tampilan Halo+...';
    }

    if (elapsed >= totalSeconds) {
      clearInterval(loadingInterval);
      localStorage.setItem(STORAGE_KEYS.ONBOARDED, 'true');
      const overlay = document.getElementById('onboarding-overlay');
      overlay.classList.add('opacity-0');
      setTimeout(() => {
        overlay.classList.add('hidden');
        overlay.classList.remove('opacity-0');
        syncProfileUI();
        renderChatList(searchInput.value.trim().toLowerCase());
        switchTab(0);
        showToast(`Selamat datang di Halo+, ${state.profile.display_name}!`, 'success');
      }, 350);
    }
  }, 1000);
}

function confirmLogoutAccount() {
  openModal('Konfirmasi Keluar', `
    <div class="space-y-4">
      <div class="flex items-center gap-3">
        <div class="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
        </div>
        <div>
          <h4 class="font-display font-bold text-[15px] text-slate-900 dark:text-white">Yakin keluar?</h4>
          <p class="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
            Kamu akan keluar dari akun aktif di Halo+.
          </p>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2 pt-1">
        <button type="button" onclick="closeModal();"
          class="halo-pill-btn px-4 py-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[12.5px] font-semibold">
          Batal
        </button>
        <button type="button" onclick="closeModal(); logoutAccount();"
          class="halo-pill-btn px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[12.5px] font-bold flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          <span>Yakin keluar</span>
        </button>
      </div>
    </div>
  `);
}

function logoutAccount() {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
  localStorage.removeItem(STORAGE_KEYS.ONBOARDED);
  state.profile = {
    id: null,
    username: '',
    display_name: '',
    bio: 'Tersedia • Terhubung di Halo+',
    avatar_data: ''
  };
  initOnboardingFlow();
}

function getAccountSlots() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACCOUNT_SLOTS) || '{}');
    return {
      slot1: raw.slot1 || null,
      slot2: raw.slot2 || null
    };
  } catch (_) {
    return { slot1: null, slot2: null };
  }
}

function setAccountSlots(slots) {
  localStorage.setItem(STORAGE_KEYS.ACCOUNT_SLOTS, JSON.stringify(slots));
  renderAccountSlotsUI();
}

function saveActiveToSlot1(acc) {
  if (!acc || !acc.username) return;
  const slots = getAccountSlots();
  if (slots.slot2 && slots.slot2.username === acc.username) {
    slots.slot2 = { ...acc };
  } else {
    slots.slot1 = { ...acc };
  }
  setAccountSlots(slots);
}

function openAddAccountSlot2Login() {
  showAuthStep(true);
}

function handleSlot2Click() {
  const slots = getAccountSlots();
  if (!slots.slot2) {
    openAddAccountSlot2Login();
    return;
  }
  switchToAccountSlot(2);
}

function switchToAccountSlot(slotNumber) {
  const slots = getAccountSlots();
  const targetAcc = slotNumber === 2 ? slots.slot2 : slots.slot1;
  if (!targetAcc) return;
  if (state.profile.username === targetAcc.username) return;

  const targetName = targetAcc.display_name || targetAcc.username;

  showAccountSwitchShimmerModal(targetName, DURATION_SWITCH_ACCOUNT_SEC, async () => {
    state.profile = { ...targetAcc };
    loadBlockedMapFromLocal();
    loadHiddenThreadsFromLocal();
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(state.profile));
    syncProfileUI();
    await fetchMessages();
    renderChatList(searchInput.value.trim().toLowerCase());
    broadcastOnlinePresence();
    showToast(`Berpindah ke akun: ${targetName}`, 'success');
  });
}

function renderAccountSlotsUI() {
  const slots = getAccountSlots();
  const activeAcc = slots.slot1 || state.profile;
  const slot1Card = document.getElementById('account-slot-1');
  const slot2Card = document.getElementById('account-slot-2');
  if (!slot1Card || !slot2Card) return;

  const isSlot2Active = slots.slot2 && state.profile.username === slots.slot2.username;

  if (activeAcc && (activeAcc.display_name || activeAcc.username)) {
    const name1 = activeAcc.display_name || activeAcc.username;
    document.getElementById('slot1-name').textContent = name1;
    document.getElementById('slot1-sub').textContent = !isSlot2Active ? 'Akun baru • Aktif' : 'Ketuk untuk pindah (5d)';
    document.getElementById('slot1-avatar').innerHTML = activeAcc.avatar_data
      ? `<img src="${activeAcc.avatar_data}" class="w-full h-full object-cover" />`
      : getInitials(name1);
  }

  if (slots.slot2) {
    const name2 = slots.slot2.display_name || slots.slot2.username;
    document.getElementById('slot2-badge').textContent = isSlot2Active ? 'SLOT AKUN 2 • AKTIF' : 'SLOT AKUN 2';
    document.getElementById('slot2-name').textContent = name2;
    document.getElementById('slot2-sub').textContent = isSlot2Active ? 'Sedang aktif' : 'Ketuk ganti akun (5d)';
    document.getElementById('slot2-avatar').innerHTML = slots.slot2.avatar_data
      ? `<img src="${slots.slot2.avatar_data}" class="w-full h-full object-cover" />`
      : getInitials(name2);
  } else {
    document.getElementById('slot2-badge').textContent = 'SLOT AKUN 2 • KOSONG';
    document.getElementById('slot2-name').textContent = 'Slot Kosong';
    document.getElementById('slot2-sub').textContent = 'Ketuk bikin akun baru';
    document.getElementById('slot2-avatar').textContent = '+';
  }

  slot1Card.className = !isSlot2Active
    ? 'halo-pill-btn cursor-pointer min-h-[104px] p-3 rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 text-white shadow-lg shadow-blue-500/30 ring-2 ring-blue-300/80 dark:ring-sky-400/70 flex flex-col justify-between transition-all'
    : 'halo-pill-btn cursor-pointer min-h-[104px] p-3 rounded-2xl bg-gradient-to-br from-blue-600/85 to-sky-500/85 text-white shadow-md flex flex-col justify-between transition-all';

  slot2Card.className = isSlot2Active
    ? 'halo-pill-btn cursor-pointer min-h-[104px] p-3 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/30 ring-2 ring-emerald-300/80 flex flex-col justify-between transition-all'
    : 'halo-pill-btn cursor-pointer min-h-[104px] p-3 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex flex-col justify-between transition-all';
}

function syncProfileUI() {
  const displayName = state.profile.display_name || state.profile.username || 'NAMA';
  document.getElementById('profile-display-name').textContent = displayName;
  document.getElementById('profile-display-bio').textContent = state.profile.bio || 'BIO/DESK';
  document.getElementById('profile-display-username').textContent = `@${state.profile.username || 'haloplus'} • Ketuk PP untuk galeri`;

  const avatarBox = document.getElementById('profile-avatar-initials');
  const statusAvatarBox = document.getElementById('status-my-avatar');

  if (state.profile.avatar_data) {
    avatarBox.innerHTML = `<img src="${state.profile.avatar_data}" alt="${escapeHTML(displayName)}" class="w-full h-full object-cover" />`;
    statusAvatarBox.innerHTML = `<img src="${state.profile.avatar_data}" alt="${escapeHTML(displayName)}" class="w-full h-full object-cover" />`;
  } else {
    const ini = getInitials(displayName);
    avatarBox.textContent = ini;
    statusAvatarBox.textContent = ini;
  }

  renderAccountSlotsUI();
}

async function handleProfileAvatarChange(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    state.profile.avatar_data = reader.result;
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(state.profile));
    saveActiveToSlot1(state.profile);
    if (state.profile.id) {
      await sbClient.from('halo_users').update({ avatar_data: state.profile.avatar_data }).eq('id', state.profile.id);
    }
    syncProfileUI();
    showToast('PP Halo+ berhasil diganti dari galeri!', 'success');
  };
  reader.readAsDataURL(file);
}

async function startSupabaseRealtimeAndLoad(opts = {}) {
  const {
    chatSkeletonSec = DURATION_EXISTING_LOGIN_MESSAGES_SEC,
    chatSkeletonLabel = 'Memuat pesan...',
    skipSkeleton = false
  } = opts;

  if (!skipSkeleton) {
    runChatSkeletonDuration(chatSkeletonSec, chatSkeletonLabel);
  }

  await Promise.all([
    fetchUsers(),
    fetchMessages({ renderImmediately: false }),
    fetchStatuses()
  ]);

  if (skipSkeleton) {
    renderChatList(searchInput.value.trim().toLowerCase());
  }

  loadCustomGroups();
  broadcastOnlinePresence();

  sbClient.removeAllChannels();

  sbClient
    .channel('halo-realtime-channel')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'halo_messages' }, async (payload) => {
      if (payload.eventType === 'DELETE' && payload.old?.id) {
        state.messages = state.messages.filter(m => String(m.id) !== String(payload.old.id));
        if (state.selectedMessageForDelete && String(state.selectedMessageForDelete.id) === String(payload.old.id)) {
          clearSelectionAndTrash();
        }
        syncBlockAndPresenceFromMessages();
        renderChatList(searchInput.value.trim().toLowerCase());
        if (state.activeChatPartner) {
          renderRoomMessages();
          updateRoomPresenceHeader();
        }
        return;
      }
      await fetchMessages();
      if (state.activeChatPartner) {
        renderRoomMessages();
        updateRoomPresenceHeader();
      }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'halo_statuses' }, async (payload) => {
      if (payload.eventType === 'DELETE' && payload.old?.id) {
        state.statuses = state.statuses.filter(s => String(s.id) !== String(payload.old.id));
        renderStatusList();
        const modalTitle = document.getElementById('modal-title')?.textContent || '';
        const modalEl = document.getElementById('custom-modal');
        if (modalEl && !modalEl.classList.contains('hidden') && modalTitle.startsWith('Status •')) {
          closeModal();
        }
        return;
      }
      await fetchStatuses();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'halo_users' }, async () => {
      await fetchUsers();
    })
    .subscribe();
}

async function fetchUsers() {
  const { data } = await sbClient
    .from('halo_users')
    .select('*')
    .order('created_at', { ascending: true });

  state.users = data || [];
  document.getElementById('total-contacts-label').textContent = state.users.length;
}

async function fetchMessages(options = { renderImmediately: true }) {
  const { data } = await sbClient
    .from('halo_messages')
    .select('*')
    .order('created_at', { ascending: true });

  state.messages = data || [];
  syncBlockAndPresenceFromMessages();
  if (options.renderImmediately !== false) {
    renderChatList(searchInput.value.trim().toLowerCase());
  }
}

async function fetchStatuses() {
  const { data } = await sbClient
    .from('halo_statuses')
    .select('*')
    .order('created_at', { ascending: false });

  state.statuses = data || [];
  renderStatusList();
}

function getMyName() {
  return state.profile.display_name || state.profile.username || 'Saya';
}

function renderCheckmarkHTML(msg, myName) {
  if (msg.sender_name !== myName || msg.msg_type === 'system_block' || msg.msg_type === 'system_presence') return '';
  if (isContactBlockedByMe(msg.receiver_name)) {
    return renderBlockedBadgeHTML(true);
  }
  if (msg.is_read) {
    return `<span class="check-read text-[11px] ml-1" title="Sudah dibaca">✓✓</span>`;
  }
  return `<span class="check-unread text-[11px] font-bold ml-1" title="Belum dibaca">✓</span>`;
}

async function markMessagesAsReadInRoom(partnerName) {
  const myName = getMyName();
  const unreadIncoming = state.messages.filter(
    m => m.sender_name === partnerName && m.receiver_name === myName && !m.is_read
  );
  if (!unreadIncoming.length) return;

  const ids = unreadIncoming.map(m => m.id);
  await sbClient
    .from('halo_messages')
    .update({ is_read: true })
    .in('id', ids);
}

function clearOutsideContactSelection() {
  state.selectedOutsideContact = null;
  document.querySelectorAll('.outside-contact-selected').forEach(el => el.classList.remove('outside-contact-selected'));
  syncMenuDotsButtonState();
}

function selectOutsideContact(contactName, cardEl) {
  if (state.selectedOutsideContact === contactName) {
    clearOutsideContactSelection();
    return;
  }
  clearOutsideContactSelection();
  state.selectedOutsideContact = contactName;
  if (cardEl) cardEl.classList.add('outside-contact-selected');
  syncMenuDotsButtonState();
  showToast(`Kontak "${contactName}" dipilih • Ketuk titik tiga (⋮)`, 'info');
}

async function toggleBlockContact(contactName) {
  const myName = getMyName();
  const currentlyBlocked = isContactBlockedByMe(contactName);
  const nextBlocked = !currentlyBlocked;

  if (nextBlocked) {
    if (!state.blockedByMe.includes(contactName)) {
      state.blockedByMe.push(contactName);
    }
  } else {
    state.blockedByMe = state.blockedByMe.filter(n => n !== contactName);
  }
  saveBlockedMapToLocal();

  await sbClient.from('halo_messages').insert([{
    sender_name: myName,
    receiver_name: contactName,
    msg_type: 'system_block',
    content: `${BLOCK_PREFIX}${JSON.stringify({ target: contactName, blocked: nextBlocked })}]`,
    is_read: false
  }]);

  clearOutsideContactSelection();
  await fetchMessages();
  if (state.activeChatPartner && state.activeChatPartner.name === contactName) {
    renderRoomMessages();
    updateRoomPresenceHeader();
  }
  showToast(
    nextBlocked ? `Kontak "${contactName}" diblokir` : `Blokir "${contactName}" dibuka`,
    nextBlocked ? 'info' : 'success'
  );
}

function hideContactThread(contactName) {
  if (!state.hiddenThreads.includes(contactName)) {
    state.hiddenThreads.push(contactName);
    saveHiddenThreadsToLocal();
  }

  const cardEl = document.querySelector(`[data-outside-contact="${CSS.escape(contactName)}"]`);
  clearOutsideContactSelection();

  if (cardEl && state.animationsEnabled) {
    cardEl.classList.add('contact-vanish-motion');
    setTimeout(() => {
      renderChatList(searchInput.value.trim().toLowerCase());
      showToast(`Kontak "${contactName}" disembunyikan dari daftar`, 'success');
    }, 340);
  } else {
    renderChatList(searchInput.value.trim().toLowerCase());
    showToast(`Kontak "${contactName}" disembunyikan dari daftar`, 'success');
  }
}

function renderChatList(filterQuery = '') {
  if (state.isSkeletonLoading) return;

  const myName = getMyName();
  const emptyState = document.getElementById('empty-chat-state');
  const container = document.getElementById('chat-list-container');
  const badge = document.getElementById('chat-count-badge');

  const partnerMap = new Map();

  state.messages.forEach(msg => {
    if (msg.msg_type === 'system_block' || msg.msg_type === 'system_presence') return;
    if (msg.sender_name === myName || msg.receiver_name === myName) {
      const partner = msg.sender_name === myName ? msg.receiver_name : msg.sender_name;
      if (!partner || partner.startsWith('GRUP:') || partner === 'SYSTEM_PRESENCE') return;
      if (state.hiddenThreads.includes(partner)) return;

      const previewText =
        msg.msg_type === 'image' ? '📷 Foto' :
        msg.msg_type === 'video' ? '🎥 Video' :
        parseMessagePayload(msg.content).body;

      partnerMap.set(partner, {
        name: partner,
        lastMsg: `${msg.sender_name === myName ? 'Anda: ' : ''}${previewText}`,
        time: formatTime(msg.created_at),
        lastRawMsg: msg
      });
    }
  });

  state.blockedByMe.forEach(blockedName => {
    if (state.hiddenThreads.includes(blockedName)) return;
    if (!partnerMap.has(blockedName)) {
      partnerMap.set(blockedName, {
        name: blockedName,
        lastMsg: '🚫 Kontak diblokir',
        time: '',
        lastRawMsg: { sender_name: myName, receiver_name: blockedName, is_read: false }
      });
    }
  });

  const threads = Array.from(partnerMap.values()).reverse().filter(t =>
    t.name.toLowerCase().includes(filterQuery) ||
    t.lastMsg.toLowerCase().includes(filterQuery)
  );

  badge.textContent = threads.length;

  if (threads.length === 0) {
    emptyState.classList.remove('hidden');
    container.classList.add('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  container.classList.remove('hidden');

  container.innerHTML = threads.map(th => {
    const u = state.users.find(x => (x.display_name || x.username) === th.name);
    const checkBadge = renderCheckmarkHTML(th.lastRawMsg, myName);
    const isSelected = state.selectedOutsideContact === th.name;
    const escapedName = escapeHTML(th.name);

    return `
      <div data-outside-contact="${escapedName}"
        onclick="clearOutsideContactSelection(); openChatRoom(${JSON.stringify(th.name).replace(/"/g, '&quot;')})"
        class="outside-contact-card ripple-btn cursor-pointer flex items-center gap-3 p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/70 hover:bg-blue-50/80 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-700/70 transition-all animate-enter ${isSelected ? 'outside-contact-selected' : ''}">
        ${renderAvatarHTML(th.name, u?.avatar_data || '', 'w-11 h-11 text-sm')}
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between">
            <h4 class="font-bold text-[14.5px] text-slate-900 dark:text-white truncate">${escapedName}</h4>
            <span class="text-[11px] text-blue-600 dark:text-sky-400 font-medium">${escapeHTML(th.time)}</span>
          </div>
          <p class="text-[12.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5 flex items-center">
            <span class="truncate">${escapeHTML(th.lastMsg)}</span>${checkBadge}
          </p>
        </div>
      </div>
    `;
  }).join('');

  attachOutsideContactPressListeners();
}

function attachOutsideContactPressListeners() {
  const cards = document.querySelectorAll('.outside-contact-card');
  cards.forEach(card => {
    const contactName = card.dataset.outsideContact;
    let pressTimer = null;
    let longPressed = false;

    const begin = () => {
      longPressed = false;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(() => {
        longPressed = true;
        selectOutsideContact(contactName, card);
      }, 420);
    };

    const cancel = () => {
      clearTimeout(pressTimer);
    };

    card.addEventListener('touchstart', begin, { passive: true });
    card.addEventListener('touchend', (e) => {
      cancel();
      if (longPressed) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    });
    card.addEventListener('touchmove', cancel, { passive: true });

    card.addEventListener('mousedown', (e) => {
      if (e.button === 0) begin();
    });
    card.addEventListener('mouseup', cancel);
    card.addEventListener('mouseleave', cancel);

    card.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      selectOutsideContact(contactName, card);
    });
  });
}

function syncTrashButtonVisibility() {
  let trashBtn = document.getElementById('room-trash-btn');
  if (!trashBtn) {
    trashBtn = document.createElement('button');
    trashBtn.id = 'room-trash-btn';
    trashBtn.type = 'button';
    trashBtn.title = 'Hapus Pesan';
    trashBtn.onclick = promptDeleteSelectedMessage;
    trashBtn.className = 'hidden ripple-btn w-10 h-10 rounded-full flex items-center justify-center bg-rose-600 hover:bg-rose-700 text-white transition-all';
    trashBtn.innerHTML = `
      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="3 6 5 6 21 6"/>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
      </svg>
    `;
    document.body.appendChild(trashBtn);
  }

  if (state.activeChatPartner && state.selectedMessageForDelete) {
    trashBtn.classList.remove('hidden');
  } else {
    trashBtn.classList.add('hidden');
  }
}

function ensureRoomTrashAndReplyUI() {
  const roomView = document.getElementById('chat-room-view');
  if (!roomView) return;

  syncTrashButtonVisibility();

  const contactNameEl = document.getElementById('room-contact-name');
  if (contactNameEl && !document.getElementById('room-contact-status')) {
    const statusEl = document.createElement('p');
    statusEl.id = 'room-contact-status';
    statusEl.className = 'text-[11px] leading-tight mt-0.5 truncate';
    contactNameEl.parentNode.appendChild(statusEl);
  }

  const formEl = roomView.querySelector('form[onsubmit*="sendRoomMessage"]');
  if (formEl && !document.getElementById('room-reply-preview-bar')) {
    const replyBar = document.createElement('div');
    replyBar.id = 'room-reply-preview-bar';
    replyBar.className = 'hidden shrink-0 px-3.5 py-2 bg-emerald-50/90 dark:bg-slate-800 border-t border-emerald-200/80 dark:border-slate-700 flex items-center justify-between gap-2';
    replyBar.innerHTML = `
      <div class="min-w-0 border-l-4 border-emerald-600 pl-2.5">
        <p id="room-reply-author" class="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 truncate">Membalas</p>
        <p id="room-reply-text" class="text-[12px] text-slate-600 dark:text-slate-300 truncate"></p>
      </div>
      <button type="button" onclick="clearReplyTarget()" class="px-2 py-1 rounded-lg bg-slate-200/80 dark:bg-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 shrink-0">
        ✕
      </button>
    `;
    formEl.parentNode.insertBefore(replyBar, formEl);
  }

  const container = document.getElementById('room-messages-container');
  if (container && !document.getElementById('room-blocked-center-card')) {
    const centerCard = document.createElement('div');
    centerCard.id = 'room-blocked-center-card';
    centerCard.className = 'hidden my-auto mx-auto max-w-xs w-full p-5 rounded-3xl bg-rose-50/95 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800/80 text-center shadow-lg center-blocked-card-anim';
    centerCard.innerHTML = `
      <div class="w-12 h-12 mx-auto mb-2.5 rounded-full bg-rose-600 text-white flex items-center justify-center text-2xl font-bold shadow-md block-icon-anim">🚫</div>
      <p id="room-blocked-center-text" class="text-[13.5px] font-bold text-rose-700 dark:text-rose-200 leading-snug"></p>
    `;
    container.parentNode.insertBefore(centerCard, container.nextSibling);
  }
}

function clearSelectionAndTrash() {
  state.selectedMessageForDelete = null;
  document.querySelectorAll('.chat-bubble-selected').forEach(el => el.classList.remove('chat-bubble-selected'));
  syncTrashButtonVisibility();
}

function selectMyMessageForDelete(msgId) {
  const myName = getMyName();
  const msg = state.messages.find(m => String(m.id) === String(msgId) && m.sender_name === myName);
  if (!msg) return;

  if (state.selectedMessageForDelete && String(state.selectedMessageForDelete.id) === String(msg.id)) {
    clearSelectionAndTrash();
    return;
  }

  state.selectedMessageForDelete = msg;
  syncTrashButtonVisibility();

  document.querySelectorAll('.chat-bubble-selected').forEach(el => el.classList.remove('chat-bubble-selected'));
  const bubble = document.querySelector(`[data-msg-id="${msg.id}"] .chat-bubble-box`);
  if (bubble) bubble.classList.add('chat-bubble-selected');
  showToast('Pesan dipilih • Ketuk logo sampah di kanan atas', 'info');
}

function promptDeleteSelectedMessage() {
  if (!state.selectedMessageForDelete) return;
  const targetMsg = state.selectedMessageForDelete;

  openModal('Hapus Pesan', `
    <p class="text-[13px] text-slate-600 dark:text-slate-300 mb-4">
      Hapus pesan ini untuk semua orang? Pesan akan menghilang ke atas.
    </p>
    <div class="flex items-center justify-end gap-2">
      <button type="button" onclick="closeModal();"
        class="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[12.5px] font-semibold">
        Batal
      </button>
      <button type="button" onclick="confirmDeleteMessageForEveryone('${escapeHTML(targetMsg.id)}')"
        class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[12.5px] font-bold">
        Hapus Pesan
      </button>
    </div>
  `);
}

async function confirmDeleteMessageForEveryone(msgId) {
  closeModal();
  const rowEl = document.querySelector(`[data-msg-id="${msgId}"]`);
  if (rowEl) {
    rowEl.classList.add('msg-deleting-up');
  }

  const { error } = await sbClient
    .from('halo_messages')
    .delete()
    .eq('id', msgId);

  clearSelectionAndTrash();

  if (error) {
    showToast(`Gagal menghapus pesan: ${error.message}`, 'info');
    await fetchMessages();
    if (state.activeChatPartner) renderRoomMessages();
    return;
  }

  setTimeout(async () => {
    state.messages = state.messages.filter(m => String(m.id) !== String(msgId));
    renderChatList(searchInput.value.trim().toLowerCase());
    if (state.activeChatPartner) renderRoomMessages();
    showToast('Pesan dihapus untuk semua orang', 'success');
  }, 400);
}

function setReplyToMessage(msgId) {
  const msg = state.messages.find(m => String(m.id) === String(msgId));
  if (!msg || msg.msg_type === 'system_block' || msg.msg_type === 'system_presence') return;

  const preview =
    msg.msg_type === 'image' ? '📷 Foto' :
    msg.msg_type === 'video' ? '🎥 Video' :
    parseMessagePayload(msg.content).body;

  state.replyingToMessage = {
    id: msg.id,
    sender_name: msg.sender_name,
    preview
  };

  ensureRoomTrashAndReplyUI();
  const bar = document.getElementById('room-reply-preview-bar');
  if (bar) {
    bar.classList.remove('hidden');
    document.getElementById('room-reply-author').textContent = `Membalas ${msg.sender_name}`;
    document.getElementById('room-reply-text').textContent = preview;
  }
  document.getElementById('room-message-input')?.focus();
}

function clearReplyTarget() {
  state.replyingToMessage = null;
  const bar = document.getElementById('room-reply-preview-bar');
  if (bar) bar.classList.add('hidden');
}

function parseMessagePayload(rawContent = '') {
  if (typeof rawContent === 'string' && rawContent.startsWith('[[HALO_REPLY:')) {
    const endIdx = rawContent.indexOf(']]');
    if (endIdx !== -1) {
      try {
        const meta = JSON.parse(rawContent.slice(13, endIdx));
        const body = rawContent.slice(endIdx + 2);
        return { reply: meta, body };
      } catch (_) {}
    }
  }
  return { reply: null, body: rawContent };
}

function attachMessageGestures() {
  const rows = document.querySelectorAll('.chat-swipe-row');
  rows.forEach(row => {
    const msgId = row.dataset.msgId;
    const isMine = row.dataset.isMine === 'true';
    let startX = 0;
    let currentX = 0;
    let isDragging = false;
    let longPressTimer = null;

    const startPress = (clientX) => {
      startX = clientX;
      currentX = 0;
      isDragging = true;

      if (isMine) {
        clearTimeout(longPressTimer);
        longPressTimer = setTimeout(() => {
          isDragging = false;
          row.style.transform = 'translateX(0px)';
          selectMyMessageForDelete(msgId);
        }, 520);
      }
    };

    const movePress = (clientX) => {
      if (!isDragging) return;
      const dx = clientX - startX;
      if (Math.abs(dx) > 10) {
        clearTimeout(longPressTimer);
      }
      currentX = Math.max(-56, Math.min(56, dx));
      row.style.transform = `translateX(${currentX}px)`;
    };

    const endPress = () => {
      clearTimeout(longPressTimer);
      if (!isDragging) return;
      isDragging = false;
      const shouldReply = Math.abs(currentX) >= 36;
      row.style.transform = 'translateX(0px)';
      if (shouldReply) {
        setReplyToMessage(msgId);
      }
    };

    row.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) startPress(e.touches[0].clientX);
    }, { passive: true });

    row.addEventListener('touchmove', (e) => {
      if (e.touches.length === 1) movePress(e.touches[0].clientX);
    }, { passive: true });

    row.addEventListener('touchend', endPress);
    row.addEventListener('touchcancel', endPress);

    row.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      startPress(e.clientX);
    });

    window.addEventListener('mousemove', (e) => {
      if (isDragging) movePress(e.clientX);
    });

    window.addEventListener('mouseup', () => {
      if (isDragging) endPress();
    });

    row.addEventListener('contextmenu', (e) => {
      if (isMine) {
        e.preventDefault();
        selectMyMessageForDelete(msgId);
      }
    });
  });
}

async function openChatRoom(partnerName) {
  clearOutsideContactSelection();
  if (state.hiddenThreads.includes(partnerName)) {
    state.hiddenThreads = state.hiddenThreads.filter(n => n !== partnerName);
    saveHiddenThreadsToLocal();
  }

  const userObj = state.users.find(u => (u.display_name || u.username) === partnerName);
  state.activeChatPartner = {
    name: partnerName,
    avatar: userObj?.avatar_data || '',
    bio: userObj?.bio || 'Pengguna Halo+'
  };
  clearRoomMediaAttachment();
  clearReplyTarget();
  clearSelectionAndTrash();
  ensureRoomTrashAndReplyUI();

  document.getElementById('room-contact-name').textContent = partnerName;
  document.getElementById('room-contact-avatar').innerHTML = state.activeChatPartner.avatar
    ? `<img src="${state.activeChatPartner.avatar}" alt="${escapeHTML(partnerName)}" class="w-full h-full object-cover" />`
    : getInitials(partnerName);

  updateRoomPresenceHeader();
  document.getElementById('chat-room-view').classList.remove('hidden');
  renderRoomMessages();
  await markMessagesAsReadInRoom(partnerName);
}

function closeChatRoom() {
  state.activeChatPartner = null;
  clearRoomMediaAttachment();
  clearReplyTarget();
  clearSelectionAndTrash();
  document.getElementById('chat-room-view').classList.add('hidden');
}

function showRoomInfoModal() {
  if (!state.activeChatPartner) return;
  const pName = state.activeChatPartner.name;
  const blockedByMe = isContactBlockedByMe(pName);
  const presence = getPartnerPresenceStatus(pName);

  openModal('Info Kontak', `
    <div class="flex items-center gap-3 mb-3">
      ${renderAvatarHTML(pName, state.activeChatPartner.avatar, 'w-12 h-12 text-sm')}
      <div>
        <h4 class="font-bold text-[15px] text-slate-900 dark:text-white">${escapeHTML(pName)}</h4>
        <p class="text-[11.5px] font-semibold ${presence.isBlocked ? 'text-rose-600' : presence.isOnline ? 'text-emerald-600' : 'text-slate-500'}">${escapeHTML(presence.text)}</p>
        <p class="text-[12px] text-slate-500 dark:text-slate-400">${escapeHTML(state.activeChatPartner.bio)}</p>
      </div>
    </div>
    <p class="text-[12px] text-slate-500 dark:text-slate-400 mb-3">
      <span class="check-unread font-bold">✓</span> Belum dibaca • <span class="check-read">✓✓</span> Sudah dibaca • <span>🚫</span> Diblokir
    </p>
    <button type="button" onclick="closeModal(); toggleBlockContact('${escapeHTML(pName)}');"
      class="w-full py-2 rounded-xl ${blockedByMe ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'} text-[12.5px] font-bold">
      ${blockedByMe ? 'Buka Blokir Kontak' : 'Blokir Kontak'}
    </button>
  `);
}

function handleRoomMediaSelect(e, type) {
  const file = e.target.files?.[0];
  if (!file) return;

  const maxBytes = type === 'video' ? 12 * 1024 * 1024 : 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    showToast(type === 'video' ? 'Ukuran video maks. 12 MB' : 'Ukuran foto maks. 5 MB', 'info');
    e.target.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    state.pendingMedia = {
      type,
      dataUrl: reader.result,
      name: file.name
    };
    const bar = document.getElementById('room-media-preview-bar');
    const content = document.getElementById('room-media-preview-content');
    bar.classList.remove('hidden');
    content.innerHTML = type === 'image'
      ? `<img src="${reader.result}" class="w-11 h-11 rounded-lg object-cover shrink-0" /><span class="text-[12px] font-medium truncate">${escapeHTML(file.name)}</span>`
      : `<video src="${reader.result}" class="w-14 h-11 rounded-lg object-cover shrink-0"></video><span class="text-[12px] font-medium truncate">${escapeHTML(file.name)}</span>`;
  };
  reader.readAsDataURL(file);
}

function clearRoomMediaAttachment() {
  state.pendingMedia = null;
  const pInput = document.getElementById('chat-photo-input');
  const vInput = document.getElementById('chat-video-input');
  if (pInput) pInput.value = '';
  if (vInput) vInput.value = '';
  const bar = document.getElementById('room-media-preview-bar');
  if (bar) bar.classList.add('hidden');
}

async function sendRoomMessage(e) {
  e.preventDefault();
  if (!state.activeChatPartner) return;

  const receiverName = state.activeChatPartner.name;
  if (isBlockedByPartner(receiverName)) {
    showToast(`🚫 Kamu telah diblokir oleh ${receiverName}`, 'info');
    return;
  }

  const input = document.getElementById('room-message-input');
  const textVal = input.value.trim();
  const myName = getMyName();

  if (!textVal && !state.pendingMedia) return;

  const replyPrefix = state.replyingToMessage
    ? `[[HALO_REPLY:${JSON.stringify({
        sender_name: state.replyingToMessage.sender_name,
        preview: state.replyingToMessage.preview
      })}]]`
    : '';

  try {
    if (state.pendingMedia) {
      const { error: mediaErr } = await sbClient.from('halo_messages').insert([{
        sender_name: myName,
        receiver_name: receiverName,
        msg_type: state.pendingMedia.type,
        content: state.pendingMedia.dataUrl,
        media_name: state.pendingMedia.name || '',
        is_read: false
      }]);
      if (mediaErr) throw mediaErr;
    }

    if (textVal) {
      const { error: txtErr } = await sbClient.from('halo_messages').insert([{
        sender_name: myName,
        receiver_name: receiverName,
        msg_type: 'text',
        content: `${replyPrefix}${textVal}`,
        is_read: false
      }]);
      if (txtErr) throw txtErr;
    }

    input.value = '';
    clearRoomMediaAttachment();
    clearReplyTarget();
    await fetchMessages();
    renderRoomMessages();
  } catch (err) {
    showToast(`Gagal mengirim pesan: ${err.message}`, 'info');
  }
}

function renderRoomMessages() {
  if (!state.activeChatPartner) return;
  ensureRoomTrashAndReplyUI();
  updateRoomPresenceHeader();

  const myName = getMyName();
  const partnerName = state.activeChatPartner.name;
  const container = document.getElementById('room-messages-container');
  const blockedCenterCard = document.getElementById('room-blocked-center-card');
  const blockedCenterText = document.getElementById('room-blocked-center-text');
  const formEl = document.getElementById('chat-room-view')?.querySelector('form[onsubmit*="sendRoomMessage"]');
  const msgInput = document.getElementById('room-message-input');

  const amIBlocked = isBlockedByPartner(partnerName);
  if (blockedCenterCard && blockedCenterText) {
    if (amIBlocked) {
      blockedCenterCard.classList.remove('hidden');
      blockedCenterText.textContent = `Kamu telah diblokir oleh ${partnerName}. Kamu tidak dapat mengirim pesan.`;
    } else {
      blockedCenterCard.classList.add('hidden');
    }
  }

  if (formEl && msgInput) {
    if (amIBlocked) {
      msgInput.disabled = true;
      msgInput.value = '';
      msgInput.placeholder = `🚫 Diblokir oleh ${partnerName}`;
      formEl.classList.add('opacity-50', 'pointer-events-none');
    } else {
      msgInput.disabled = false;
      msgInput.placeholder = 'Ketik pesan...';
      formEl.classList.remove('opacity-50', 'pointer-events-none');
    }
  }

  const conv = state.messages.filter(m =>
    m.msg_type !== 'system_block' &&
    m.msg_type !== 'system_presence' &&
    ((m.sender_name === myName && m.receiver_name === partnerName) ||
     (m.sender_name === partnerName && (m.receiver_name === myName || m.receiver_name.startsWith('GRUP:'))))
  );

  if (conv.length === 0) {
    container.innerHTML = `<p class="text-center text-[11.5px] text-slate-400 py-8">${
      amIBlocked ? '' : 'Belum ada pesan di ruang ini. Geser pesan ke kiri/kanan untuk balas!'
    }</p>`;
    syncTrashButtonVisibility();
    return;
  }

  container.innerHTML = conv.map(m => {
    const isMine = m.sender_name === myName;
    const parsed = m.msg_type === 'text' ? parseMessagePayload(m.content) : { reply: null, body: m.content };

    let bodyContent = '';
    if (m.msg_type === 'image') {
      bodyContent = `<img src="${parsed.body}" alt="Foto" class="max-w-[230px] rounded-xl object-cover mb-1" />`;
    } else if (m.msg_type === 'video') {
      bodyContent = `<video src="${parsed.body}" controls playsinline class="max-w-[240px] rounded-xl bg-black mb-1"></video>`;
    } else {
      bodyContent = `<p class="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">${escapeHTML(parsed.body)}</p>`;
    }

    const replyQuoteHTML = parsed.reply
      ? `<div class="mb-1.5 px-2.5 py-1.5 rounded-xl text-[11.5px] border-l-4 ${
          isMine
            ? 'bg-blue-700/70 border-sky-200 text-blue-50'
            : 'bg-slate-100 dark:bg-slate-700/70 border-emerald-600 text-slate-700 dark:text-slate-200'
        }">
          <p class="font-bold text-[10.5px] truncate">${escapeHTML(parsed.reply.sender_name)}</p>
          <p class="truncate opacity-90">${escapeHTML(parsed.reply.preview)}</p>
        </div>`
      : '';

    const checkIcon = isMine
      ? (isContactBlockedByMe(partnerName)
          ? renderBlockedBadgeHTML(true)
          : (m.is_read
              ? `<span class="check-read text-[11px] ml-1" title="Sudah dibaca">✓✓</span>`
              : `<span class="check-unread text-[11px] font-bold ml-1" title="Belum dibaca">✓</span>`))
      : '';

    const selectedClass = state.selectedMessageForDelete && String(state.selectedMessageForDelete.id) === String(m.id)
      ? 'chat-bubble-selected'
      : '';

    return `
      <div data-msg-id="${escapeHTML(m.id)}" data-is-mine="${isMine}"
        class="chat-swipe-row flex ${isMine ? 'justify-end' : 'justify-start'} animate-enter">
        <div class="chat-bubble-box max-w-[78%] px-3.5 py-2 rounded-2xl shadow-sm ${selectedClass} ${
          isMine
            ? 'bg-blue-600 text-white rounded-br-sm'
            : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-100 dark:border-slate-700/70 rounded-bl-sm'
        }">
          ${!isMine ? `<p class="text-[10.5px] font-bold text-blue-600 dark:text-sky-400 mb-0.5">${escapeHTML(m.sender_name)}</p>` : ''}
          ${replyQuoteHTML}
          ${bodyContent}
          <span class="flex items-center justify-end text-[10px] mt-1 ${isMine ? 'text-blue-100' : 'text-slate-400'}">
            ${formatTime(m.created_at)}${checkIcon}
          </span>
        </div>
      </div>
    `;
  }).join('');

  attachMessageGestures();
  syncTrashButtonVisibility();
  container.scrollTop = container.scrollHeight;
}

function openContactsModal() {
  const listHTML = state.users.length
    ? state.users.map(u => {
        const uName = u.display_name || u.username;
        return `
          <div onclick="openChatRoom(${JSON.stringify(uName).replace(/"/g, '&quot;')}); closeModal();"
            class="ripple-btn cursor-pointer flex items-center gap-3 p-2.5 rounded-2xl hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors">
            ${renderAvatarHTML(uName, u.avatar_data, 'w-10 h-10 text-xs')}
            <div class="flex-1 min-w-0">
              <h4 class="font-semibold text-[13.5px] text-slate-800 dark:text-white truncate">${escapeHTML(uName)}</h4>
              <p class="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">${escapeHTML(u.bio || 'Pengguna Halo+')}</p>
            </div>
            <span class="px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-[11px] font-semibold">Chat</span>
          </div>
        `;
      }).join('')
    : `<p class="text-center text-[12.5px] text-slate-400 py-4">Belum ada pengguna lain terdaftar.</p>`;

  openModal(`Semua Kontak (${state.users.length})`, `
    <div class="max-h-64 overflow-y-auto space-y-1.5 pr-1">
      ${listHTML}
    </div>
  `);
}

function openNewChatModal() {
  const optionsHTML = state.users
    .filter(u => (u.display_name || u.username) !== getMyName())
    .map(u => {
      const name = u.display_name || u.username;
      return `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`;
    }).join('');

  openModal('Mulai Chat Baru', `
    <form onsubmit="handleCreateChat(event)" class="space-y-3">
      <div>
        <label class="block text-[12px] font-semibold mb-1 text-slate-700 dark:text-slate-300">Pilih Kontak Pengguna atau Ketik Nama</label>
        ${optionsHTML ? `
          <select id="select-existing-contact" onchange="document.getElementById('new-chat-name').value = this.value"
            class="w-full px-3 py-2 mb-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[13px] text-slate-900 dark:text-white">
            <option value="">-- Pilih dari pengguna terdaftar --</option>
            ${optionsHTML}
          </select>
        ` : ''}
        <input id="new-chat-name" type="text" required placeholder="Nama tujuan chat"
          class="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500" />
      </div>
      <div>
        <label class="block text-[12px] font-semibold mb-1 text-slate-700 dark:text-slate-300">Pesan Pertama</label>
        <input id="new-chat-msg" type="text" required placeholder="Halo! Apa kabar?"
          class="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500" />
      </div>
      <button type="submit" class="ripple-btn btn-green-primary w-full py-2.5 rounded-xl text-white font-semibold text-[13.5px]">
        Kirim & Buka Room Chat
      </button>
    </form>
  `);
}

async function handleCreateChat(e) {
  e.preventDefault();
  const targetName = document.getElementById('new-chat-name').value.trim();
  const msg = document.getElementById('new-chat-msg').value.trim();
  if (!targetName || !msg) return;

  if (isBlockedByPartner(targetName)) {
    showToast(`🚫 Kamu telah diblokir oleh ${targetName}`, 'info');
    return;
  }

  const { error } = await sbClient.from('halo_messages').insert([{
    sender_name: getMyName(),
    receiver_name: targetName,
    msg_type: 'text',
    content: msg,
    is_read: false
  }]);

  if (error) {
    showToast(`Gagal mengirim: ${error.message}`, 'info');
    return;
  }

  state.hiddenThreads = state.hiddenThreads.filter(n => n !== targetName);
  saveHiddenThreadsToLocal();
  closeModal();
  switchTab(0);
  await fetchMessages();
  openChatRoom(targetName);
}

function openGroupChatRoom(groupName) {
  clearOutsideContactSelection();
  state.activeChatPartner = {
    name: groupName,
    avatar: '',
    bio: 'Ruang Grup Komunitas Halo+'
  };
  clearRoomMediaAttachment();
  clearReplyTarget();
  clearSelectionAndTrash();
  ensureRoomTrashAndReplyUI();

  document.getElementById('room-contact-name').textContent = groupName;
  document.getElementById('room-contact-avatar').textContent = getInitials(groupName);
  const statusEl = document.getElementById('room-contact-status');
  if (statusEl) statusEl.innerHTML = `<span class="text-emerald-600 dark:text-emerald-400 font-medium">Grup Komunitas</span>`;
  document.getElementById('chat-room-view').classList.remove('hidden');

  const blockedCenterCard = document.getElementById('room-blocked-center-card');
  if (blockedCenterCard) blockedCenterCard.classList.add('hidden');
  const msgInput = document.getElementById('room-message-input');
  const formEl = document.getElementById('chat-room-view')?.querySelector('form[onsubmit*="sendRoomMessage"]');
  if (msgInput && formEl) {
    msgInput.disabled = false;
    msgInput.placeholder = 'Ketik pesan...';
    formEl.classList.remove('opacity-50', 'pointer-events-none');
  }

  const container = document.getElementById('room-messages-container');
  const groupMsgs = state.messages.filter(m => m.receiver_name === `GRUP:${groupName}`);
  container.innerHTML = groupMsgs.length
    ? groupMsgs.map(m => {
        const parsed = m.msg_type === 'text' ? parseMessagePayload(m.content) : { reply: null, body: m.content };
        return `
          <div class="flex ${m.sender_name === getMyName() ? 'justify-end' : 'justify-start'}">
            <div class="max-w-[78%] px-3.5 py-2 rounded-2xl ${m.sender_name === getMyName() ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white'}">
              <p class="text-[10.5px] font-bold opacity-80">${escapeHTML(m.sender_name)}</p>
              ${m.msg_type === 'image' ? `<img src="${parsed.body}" class="max-w-[220px] rounded-xl mt-1" />` :
                m.msg_type === 'video' ? `<video src="${parsed.body}" controls class="max-w-[230px] rounded-xl mt-1"></video>` :
                `<p class="text-[13.5px]">${escapeHTML(parsed.body)}</p>`}
            </div>
          </div>
        `;
      }).join('')
    : `<p class="text-center text-[11.5px] text-slate-400 py-8">Selamat datang di ${escapeHTML(groupName)}!</p>`;
}

function loadCustomGroups() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_GROUPS) || '[]');
    saved.forEach(g => appendGroupCard(g, false));
  } catch (_) {}
}

function appendGroupCard(gName, save = true) {
  const list = document.getElementById('group-list');
  const badge = document.getElementById('group-count-badge');
  badge.textContent = list.children.length + 1;

  const card = document.createElement('div');
  card.className = 'ripple-btn cursor-pointer p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/70 hover:bg-blue-50/70 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-700/70 transition-all animate-enter';
  card.onclick = () => openGroupChatRoom(gName);
  card.innerHTML = `
    <div class="flex items-center gap-3">
      <div class="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm font-bold">
        ${escapeHTML(getInitials(gName))}
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center justify-between">
          <h3 class="font-bold text-[14.5px] text-slate-900 dark:text-white truncate">${escapeHTML(gName)}</h3>
          <span class="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Grup</span>
        </div>
        <p class="text-[12.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">Ketuk untuk masuk ke grup "${escapeHTML(gName)}"</p>
      </div>
    </div>
  `;
  list.appendChild(card);

  if (save) {
    const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_GROUPS) || '[]');
    current.push(gName);
    localStorage.setItem(STORAGE_KEYS.CUSTOM_GROUPS, JSON.stringify(current));
  }
}

function openNewGroupModal() {
  openModal('Buat Grup Baru', `
    <form onsubmit="handleCreateGroup(event)" class="space-y-3">
      <div>
        <label class="block text-[12px] font-semibold mb-1">Nama Grup</label>
        <input id="new-group-name" type="text" required placeholder="Contoh: Tim Project Halo+"
          class="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500" />
      </div>
      <button type="submit" class="ripple-btn btn-green-primary w-full py-2.5 rounded-xl text-white font-semibold text-[13.5px]">
        Buat Grup Sekarang
      </button>
    </form>
  `);
}

function handleCreateGroup(e) {
  e.preventDefault();
  const gName = document.getElementById('new-group-name').value.trim();
  if (!gName) return;
  appendGroupCard(gName, true);
  closeModal();
  switchTab(2);
  showToast(`Grup "${gName}" berhasil dibuat`, 'success');
}

function openNewStatusModal() {
  state.pendingStatusMedia = null;
  openModal('Buat Status (Teks / Foto / Video)', `
    <form onsubmit="handlePostStatus(event)" class="space-y-3">
      <div>
        <label class="block text-[12px] font-semibold mb-1">Teks / Caption Status</label>
        <textarea id="status-text-input" rows="2" placeholder="Tulis status atau caption..."
          class="w-full p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"></textarea>
      </div>
      <div class="flex gap-2">
        <label class="flex-1 cursor-pointer py-2 px-3 rounded-xl bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-sky-400 text-[12px] font-semibold text-center border border-blue-100 dark:border-slate-700">
          📷 Pilih Foto
          <input type="file" accept="image/*" class="hidden" onchange="handleStatusFileSelect(event, 'image')" />
        </label>
        <label class="flex-1 cursor-pointer py-2 px-3 rounded-xl bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-sky-400 text-[12px] font-semibold text-center border border-blue-100 dark:border-slate-700">
          🎥 Pilih Video
          <input type="file" accept="video/*" class="hidden" onchange="handleStatusFileSelect(event, 'video')" />
        </label>
      </div>
      <div id="status-media-preview" class="text-[11.5px] text-emerald-600 dark:text-emerald-400 font-medium"></div>
      <button type="submit" class="ripple-btn btn-green-primary w-full py-2.5 rounded-xl text-white font-semibold text-[13.5px]">
        Bagikan ke Semua Pengguna
      </button>
    </form>
  `);
}

function handleStatusFileSelect(e, type) {
  const file = e.target.files?.[0];
  if (!file) return;
  const maxBytes = type === 'video' ? 12 * 1024 * 1024 : 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    showToast(type === 'video' ? 'Video maks. 12 MB' : 'Foto maks. 5 MB', 'info');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    state.pendingStatusMedia = { type, dataUrl: reader.result };
    document.getElementById('status-media-preview').textContent = `✓ ${type === 'video' ? 'Video' : 'Foto'} siap dibagikan: ${file.name}`;
  };
  reader.readAsDataURL(file);
}

async function handlePostStatus(e) {
  e.preventDefault();
  const caption = document.getElementById('status-text-input').value.trim();
  const media = state.pendingStatusMedia;

  if (!caption && !media) {
    showToast('Isi teks status atau pilih foto/video', 'info');
    return;
  }

  const payload = {
    author_name: getMyName(),
    author_avatar: state.profile.avatar_data || '',
    status_type: media ? media.type : 'text',
    content: media ? media.dataUrl : caption,
    caption: media ? caption : '',
    bg_color: 'from-blue-600 to-sky-500'
  };

  const { error } = await sbClient.from('halo_statuses').insert([payload]);
  if (error) {
    showToast(`Gagal memposting status: ${error.message}`, 'info');
    return;
  }

  state.pendingStatusMedia = null;
  document.getElementById('my-status-subtitle').textContent = `Baru saja • ${caption || (media.type === 'video' ? 'Video' : 'Foto')}`;
  closeModal();
  switchTab(1);
  await fetchStatuses();
  showToast('Status dibagikan ke semua pengguna!', 'success');
}

async function deleteStatusRealtime(statusId, fromViewer = false, ev = null) {
  if (ev) ev.stopPropagation();

  const { error } = await sbClient
    .from('halo_statuses')
    .delete()
    .eq('id', statusId);

  if (error) {
    showToast(`Gagal menghapus status: ${error.message}`, 'info');
    return;
  }

  state.statuses = state.statuses.filter(s => String(s.id) !== String(statusId));
  renderStatusList();

  const myName = getMyName();
  const remainingMine = state.statuses.filter(s => s.author_name === myName);
  const subEl = document.getElementById('my-status-subtitle');
  if (subEl && remainingMine.length === 0) {
    subEl.textContent = 'Ketuk untuk menambah status';
  }

  if (fromViewer) closeModal();
  showToast('Status dihapus untuk semua pengguna', 'success');
}

function renderStatusList() {
  const list = document.getElementById('status-list');
  const myName = getMyName();

  if (!state.statuses.length) {
    list.innerHTML = `<p class="text-[12.5px] text-slate-400 dark:text-slate-500 text-center py-6">Belum ada status dari pengguna. Jadilah yang pertama!</p>`;
    return;
  }

  list.innerHTML = state.statuses.map(st => {
    const tag = st.status_type === 'video' ? '🎥 Video' : st.status_type === 'image' ? '📷 Foto' : '💬 Teks';
    const isMine = st.author_name === myName;
    const escapedId = escapeHTML(st.id);

    return `
      <div onclick="openStatusViewer('${escapedId}')"
        class="ripple-btn cursor-pointer flex items-center gap-3 p-2.5 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
        <div class="p-[2px] rounded-full bg-gradient-to-tr from-blue-600 via-sky-400 to-emerald-500 shrink-0">
          <div class="w-11 h-11 rounded-full bg-white dark:bg-slate-900 p-[2px]">
            ${renderAvatarHTML(st.author_name, st.author_avatar, 'w-full h-full text-xs')}
          </div>
        </div>
        <div class="flex-1 min-w-0">
          <h4 class="font-semibold text-[14px] text-slate-800 dark:text-white truncate">${escapeHTML(st.author_name)}</h4>
          <p class="text-[12px] text-slate-500 dark:text-slate-400 truncate">${tag} • ${formatTime(st.created_at)}</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          ${isMine ? `
            <button type="button" onclick="deleteStatusRealtime('${escapedId}', false, event)" title="Hapus Status"
              class="w-7 h-7 rounded-full bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center text-xs font-bold transition-colors">
              🗑️
            </button>
          ` : ''}
          <span class="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-sky-400">Lihat</span>
        </div>
      </div>
    `;
  }).join('');
}

function openStatusViewer(statusId) {
  const st = state.statuses.find(item => String(item.id) === String(statusId));
  if (!st) return;

  let viewerBody = '';
  if (st.status_type === 'image') {
    viewerBody = `
      <div class="rounded-2xl overflow-hidden bg-slate-950">
        <img src="${st.content}" alt="Status Foto" class="w-full max-h-72 object-contain mx-auto" />
      </div>
      ${st.caption ? `<p class="mt-3 text-[13.5px] text-slate-800 dark:text-slate-100 text-center">${escapeHTML(st.caption)}</p>` : ''}
    `;
  } else if (st.status_type === 'video') {
    viewerBody = `
      <div class="rounded-2xl overflow-hidden bg-slate-950">
        <video src="${st.content}" controls autoplay playsinline class="w-full max-h-72 mx-auto"></video>
      </div>
      ${st.caption ? `<p class="mt-3 text-[13.5px] text-slate-800 dark:text-slate-100 text-center">${escapeHTML(st.caption)}</p>` : ''}
    `;
  } else {
    viewerBody = `
      <div class="p-6 rounded-2xl bg-gradient-to-br ${st.bg_color || 'from-blue-600 to-sky-500'} text-white text-center shadow-inner">
        <p class="text-[16px] font-semibold leading-relaxed">${escapeHTML(st.content)}</p>
      </div>
    `;
  }

  const deleteBtnHTML = st.author_name === getMyName()
    ? `<div class="mt-3 flex justify-center">
         <button type="button" onclick="deleteStatusRealtime('${escapeHTML(st.id)}', true)"
           class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[12.5px] font-bold flex items-center gap-1.5">
           <span>🗑️</span>
           <span>Hapus Status</span>
         </button>
       </div>`
    : '';

  openModal(`Status • ${escapeHTML(st.author_name)}`, `
    ${viewerBody}
    ${deleteBtnHTML}
    <p class="text-[11px] text-slate-400 text-center mt-3">${formatTime(st.created_at)}</p>
  `);
}

function openEditProfileModal() {
  openModal('Edit Profil Halo+', `
    <form onsubmit="handleSaveProfile(event)" class="space-y-3">
      <div>
        <label class="block text-[12px] font-semibold mb-1">Nama Tampilan</label>
        <input id="edit-name" type="text" required value="${escapeHTML(getMyName())}"
          class="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500" />
      </div>
      <div>
        <label class="block text-[12px] font-semibold mb-1">Bio / Deskripsi</label>
        <input id="edit-bio" type="text" required value="${escapeHTML(state.profile.bio)}"
          class="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500" />
      </div>
      <button type="submit" class="ripple-btn btn-green-primary w-full py-2.5 rounded-xl text-white font-semibold text-[13.5px]">
        Simpan Perubahan
      </button>
    </form>
  `);
}

async function handleSaveProfile(e) {
  e.preventDefault();
  state.profile.display_name = document.getElementById('edit-name').value.trim();
  state.profile.bio = document.getElementById('edit-bio').value.trim();
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(state.profile));
  saveActiveToSlot1(state.profile);

  if (state.profile.id) {
    await sbClient
      .from('halo_users')
      .update({
        display_name: state.profile.display_name,
        bio: state.profile.bio
      })
      .eq('id', state.profile.id);
  }

  syncProfileUI();
  closeModal();
  showToast('Profil diperbarui', 'success');
}

function formatTime(isoStr) {
  if (!isoStr) return 'Baru saja';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return 'Baru saja';
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

window.addEventListener('DOMContentLoaded', () => {
  switchTab(0);
  renderAccountSlotsUI();
  initOnboardingFlow();
  setInterval(() => {
    broadcastOnlinePresence();
    updateRoomPresenceHeader();
  }, 45000);
});
