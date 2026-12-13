/**
 * Nabe Sistemi — Authentic Android WhatsApp Dark UI Controller
 * Full-screen Back-button Settings • Official Dark Wallpaper • Neutral -> Green Like Button
 */

import { NabeStore, trNorm, DEFAULT_PROMPT, DEFAULT_COUNT } from './store.js?v=15';
import { WP_ICONS } from './themes.js?v=8';

const store = new NabeStore();

// UI State
let activeTab = 'chats';
let activeFilter = 'all';
let searchQuery = '';
let selectedCatId = null;
let settingsOpen = false;
let requestOpen = false;
let inputReaderOpen = false;
let activeReaderInput = null;
let starFilterOnly = false;
let longPressTimer = null;
let sheetCloseTimer = null;
let copyResetTimer = null;

// DOM Refs
const el = {
  app: document.getElementById('app'),
  brandTitle: document.getElementById('brand-title'),
  searchInput: document.getElementById('search-input'),
  btnClearSearch: document.getElementById('btn-clear-search'),
  btnOpenSettings: document.getElementById('btn-open-settings'),

  navItems: document.querySelectorAll('.nav-item'),
  navUnreadBadge: document.getElementById('nav-unread-badge'),
  navQueueBadge: document.getElementById('nav-queue-badge'),

  tabChats: document.getElementById('tab-chats'),
  tabInputs: document.getElementById('tab-inputs'),
  tabHistory: document.getElementById('tab-history'),
  tabRequests: document.getElementById('tab-requests'),
  chatFilters: document.getElementById('chat-filters'),
  countUnreadChip: document.getElementById('count-unread-chip'),
  filterStarIcon: document.getElementById('filter-star-icon'),
  chatList: document.getElementById('chat-list'),
  inputsList: document.getElementById('inputs-list'),
  inputsSummary: document.getElementById('inputs-summary'),
  btnLoadMoreInputs: document.getElementById('btn-load-more-inputs'),
  historyList: document.getElementById('history-list'),
  historySummary: document.getElementById('history-summary'),
  btnLoadMoreHistory: document.getElementById('btn-load-more-history'),
  requestList: document.getElementById('request-list'),
  btnNewRequestInline: document.getElementById('btn-new-request-inline'),

  chatEmptyDesktop: document.getElementById('chat-empty-desktop'),
  chatActiveView: document.getElementById('chat-active-view'),
  btnChatBack: document.getElementById('btn-chat-back'),
  btnChatTitleArea: document.getElementById('btn-chat-title-area'),
  chatHeaderTitle: document.getElementById('chat-header-title'),
  chatHeaderSub: document.getElementById('chat-header-sub'),
  btnChatStarFilter: document.getElementById('btn-chat-star-filter'),
  btnChatExport: document.getElementById('btn-chat-export'),
  btnChatMenu: document.getElementById('btn-chat-menu'),
  chatMessages: document.getElementById('chat-messages'),

  settingsScreen: document.getElementById('settings-screen'),
  btnSettingsBack: document.getElementById('btn-settings-back'),
  settingsBody: document.getElementById('settings-body'),

  requestScreen: document.getElementById('request-screen'),
  btnRequestBack: document.getElementById('btn-request-back'),
  requestBody: document.getElementById('request-body'),

  inputReaderScreen: document.getElementById('input-reader-screen'),
  btnInputReaderBack: document.getElementById('btn-input-reader-back'),
  inputReaderTitle: document.getElementById('input-reader-title'),
  btnInputCopy: document.getElementById('btn-input-copy'),
  inputReaderBody: document.getElementById('input-reader-body'),

  setupOverlay: document.getElementById('setup-overlay'),
  setupForm: document.getElementById('setup-form'),
  setupTokenInput: document.getElementById('setup-token-input'),
  setupError: document.getElementById('setup-error'),
  btnSetupConnect: document.getElementById('btn-setup-connect'),

  sheetBackdrop: document.getElementById('sheet-backdrop'),
  sheetPanel: document.getElementById('sheet-panel'),
  sheetDragZone: document.getElementById('sheet-drag-zone'),
  sheetContent: document.getElementById('sheet-content')
};

// ============================================================================
// Helpers
// ============================================================================

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatListDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  }
  const diffDays = Math.floor((now - d) / 86400000);
  if (diffDays === 1) return 'Dün';
  return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
}

// ============================================================================
// Bottom Sheet (for Nabe Actions, Move, Rename, New Request — NOT Settings)
// ============================================================================

function openSheet(html) {
  clearTimeout(sheetCloseTimer);
  el.sheetContent.innerHTML = html;
  el.sheetContent.scrollTop = 0;
  el.sheetPanel.classList.remove('dragging');
  el.sheetPanel.style.transform = '';
  el.sheetBackdrop.style.opacity = '';
  el.sheetBackdrop.classList.remove('hidden', 'open');
  el.sheetBackdrop.setAttribute('aria-hidden', 'false');

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      el.sheetBackdrop.classList.add('open');
    });
  });
}

function closeSheet() {
  if (el.sheetBackdrop.classList.contains('hidden')) return;
  clearTimeout(sheetCloseTimer);
  el.sheetPanel.classList.remove('dragging');
  el.sheetPanel.style.transform = '';
  el.sheetBackdrop.style.opacity = '';
  el.sheetBackdrop.classList.remove('open');
  el.sheetBackdrop.setAttribute('aria-hidden', 'true');

  sheetCloseTimer = setTimeout(() => {
    el.sheetBackdrop.classList.add('hidden');
    el.sheetContent.innerHTML = '';
  }, 260);
}

el.sheetBackdrop.addEventListener('click', (e) => {
  if (e.target === el.sheetBackdrop) closeSheet();
});

// ============================================================================
// Full-Screen Settings Page (Closed ONLY via Back Button, Zero Swipe-Down)
// ============================================================================

let deferredInstallPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (settingsOpen) renderSettingsBody(false);
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  if (settingsOpen) renderSettingsBody(false);
});

function renderSettingsBody(savedNotice = false) {
  const isNative = Boolean(window.NabeAndroid?.isNativeApp?.());
  const hasWidget = isNative ? Boolean(window.NabeAndroid?.hasBadgeWidget?.()) : false;
  const canPin = isNative ? Boolean(window.NabeAndroid?.canPinBadgeIcon?.()) : false;
  const canSwitchIcon = isNative && typeof window.NabeAndroid?.setIconStyle === 'function';
  const currentIconStyle = canSwitchIcon ? (window.NabeAndroid.getIconStyle?.() === '4a' ? '4a' : '2a') : '2a';
  const showInstallBlock = !isNative && Boolean(deferredInstallPrompt);

  el.settingsBody.innerHTML = `
    ${
      isNative
        ? `<div class="settings-group" style="padding-top:6px;">
            <span class="settings-label">Ana Ekran Simge Rozeti</span>
            <p class="muted-text" style="margin:0;">
              ${
                hasWidget
                  ? 'Rozetli Nabe simgesi ana ekranda aktif. Bildirim göndermeden sadece simgede okunmamış sayısını gösterir.'
                  : 'Bildirim göndermeden sadece ana ekran simgesinde okunmamış sayısını görmek için rozetli Nabe simgesini ana ekrana ekleyin.'
              }
            </p>
            ${
              !hasWidget && canPin
                ? '<button type="button" id="btn-pin-badge-icon" class="primary-btn full">Ana Ekrana Rozetli Simge Ekle</button>'
                : ''
            }
            ${
              canSwitchIcon
                ? `<div class="icon-picker-block">
                    <span class="field-label" style="margin-bottom:6px;display:block;">Uygulama & Rozet Logosu</span>
                    <div class="icon-picker-grid">
                      <button type="button" class="icon-pick-card ${currentIconStyle === '2a' ? 'active' : ''}" data-icon-style="2a">
                        <span class="icon-pick-preview">
                          <svg viewBox="0 0 120 120" width="48" height="48" aria-hidden="true">
                            <defs>
                              <radialGradient id="sbg2a" cx="32%" cy="24%" r="78%"><stop offset="0%" stop-color="#22282C"/><stop offset="68%" stop-color="#111517"/><stop offset="100%" stop-color="#080A0B"/></radialGradient>
                              <linearGradient id="sgr2a" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#55EE93"/><stop offset="100%" stop-color="#118340"/></linearGradient>
                            </defs>
                            <circle cx="60" cy="60" r="56" fill="url(#sbg2a)"/>
                            <polygon points="34,88 34,32 47,32 47,88" fill="#F3EED9"/>
                            <polygon points="73,88 73,32 86,32 86,88" fill="#F3EED9"/>
                            <polygon points="50,32 62,32 70,88 58,88" fill="url(#sgr2a)"/>
                          </svg>
                          <span class="icon-pick-mini-badge badge-2a">8</span>
                        </span>
                        <span class="icon-pick-title">2A · Geometrik N</span>
                      </button>
                      <button type="button" class="icon-pick-card ${currentIconStyle === '4a' ? 'active' : ''}" data-icon-style="4a">
                        <span class="icon-pick-preview">
                          <svg viewBox="0 0 120 120" width="48" height="48" aria-hidden="true">
                            <defs>
                              <radialGradient id="sbg4a" cx="30%" cy="22%" r="82%"><stop offset="0%" stop-color="#20854F"/><stop offset="56%" stop-color="#104F2E"/><stop offset="100%" stop-color="#072515"/></radialGradient>
                            </defs>
                            <circle cx="60" cy="60" r="56" fill="url(#sbg4a)"/>
                            <text x="58" y="84" text-anchor="middle" fill="#F3EED9" font-size="84" font-weight="700" font-style="italic" font-family="Georgia, serif">n</text>
                          </svg>
                          <span class="icon-pick-mini-badge badge-4a">8</span>
                        </span>
                        <span class="icon-pick-title">4A · Zümrüt n</span>
                      </button>
                    </div>
                  </div>`
                : ''
            }
            <button type="button" id="btn-native-battery" class="secondary-btn full">Arka Plan / Pil Ayarları</button>
          </div>`
        : ''
    }

    ${
      showInstallBlock
        ? `<div class="settings-group" style="padding-top:6px;">
            <span class="settings-label">Uygulama Kurulumu</span>
            <button type="button" id="btn-install-pwa" class="primary-btn full">Uygulamayı Yükle</button>
          </div>`
        : ''
    }

    <div class="settings-group" style="${isNative || showInstallBlock ? '' : 'padding-top:6px;'}">
      <span class="settings-label">Varsayılan Üretim Ayarları</span>
      <label class="field-label">
        <span>Varsayılan Prompt</span>
        <textarea id="set-def-prompt" class="text-area sm">${esc(store.queue.defaultPrompt || DEFAULT_PROMPT)}</textarea>
      </label>
      <label class="field-label">
        <span>Varsayılan Adet</span>
        <input type="number" id="set-def-count" class="text-input" min="1" max="100" value="${Number(store.queue.defaultCount || DEFAULT_COUNT)}">
      </label>
      <button type="button" id="btn-save-defaults" class="primary-btn full">Varsayılanları Kaydet</button>
      ${savedNotice ? '<div class="saved-note">Kaydedildi.</div>' : ''}
    </div>

    <div class="settings-group">
      <span class="settings-label">Veri & Yedekleme</span>
      <div class="btn-row">
        <button type="button" id="btn-set-sync" class="secondary-btn">Şimdi Yenile</button>
        <button type="button" id="btn-set-backup" class="secondary-btn">JSON Yedekle</button>
      </div>
      ${store.syncError ? `<div class="form-error">${esc(store.syncError)}</div>` : ''}
    </div>

    <div class="settings-group">
      <span class="settings-label">GitHub Bağlantısı</span>
      <p class="muted-text" style="margin:0;">Depo: <strong>nabedergisi/nabe-sistemi-data</strong></p>
      <button type="button" id="btn-change-token" class="sheet-action-btn danger">
        <span>GitHub Token'ı Değiştir / Çıkış</span>
      </button>
    </div>
  `;

  document.getElementById('btn-pin-badge-icon')?.addEventListener('click', () => {
    window.NabeAndroid?.pinBadgeIcon?.();
    setTimeout(() => {
      if (settingsOpen) renderSettingsBody(false);
    }, 1200);
  });

  el.settingsBody.querySelectorAll('[data-icon-style]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const style = btn.dataset.iconStyle === '4a' ? '4a' : '2a';
      window.NabeAndroid?.setIconStyle?.(style);
      renderSettingsBody(false);
      showToast(style === '4a' ? 'Logo: 4A Zümrüt n olarak güncellendi' : 'Logo: 2A Geometrik N olarak güncellendi');
    });
  });

  document.getElementById('btn-native-battery')?.addEventListener('click', () => {
    window.NabeAndroid?.openBatterySettings?.();
  });

  document.getElementById('btn-install-pwa')?.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    renderSettingsBody(false);
  });

  document.getElementById('btn-save-defaults').addEventListener('click', async () => {
    const p = document.getElementById('set-def-prompt').value;
    const c = document.getElementById('set-def-count').value;
    await store.updateQueueDefaults({ defaultPrompt: p, defaultCount: c });
    renderSettingsBody(true);
  });

  document.getElementById('btn-set-sync').addEventListener('click', async () => {
    await store.refreshFromRemote();
    renderSettingsBody(false);
  });

  document.getElementById('btn-set-backup').addEventListener('click', async () => {
    await store.exportFullBackupJson();
  });

  document.getElementById('btn-change-token').addEventListener('click', () => {
    closeSettingsScreen();
    store.disconnectToken();
  });
}

function openSettingsScreen({ pushHistory = true } = {}) {
  settingsOpen = true;
  renderSettingsBody(false);
  el.settingsBody.scrollTop = 0;
  el.settingsScreen.classList.remove('hidden');
  if (pushHistory) {
    history.pushState({ nabeSettings: true }, '');
  }
}

function closeSettingsScreen({ fromPopState = false } = {}) {
  if (!settingsOpen) return;
  settingsOpen = false;
  el.settingsScreen.classList.add('hidden');
  if (!fromPopState && history.state?.nabeSettings) {
    history.back();
  }
}

el.btnSettingsBack.addEventListener('click', () => closeSettingsScreen());

// ============================================================================
// Render Functions
// ============================================================================

function renderAll() {
  if (el.filterStarIcon) el.filterStarIcon.innerHTML = WP_ICONS.starSvg;
  el.setupOverlay.classList.toggle('hidden', !store.needsSetup());
  renderBadges();
  renderChatList();
  if (activeTab === 'inputs') renderInputsList();
  if (activeTab === 'history') renderHistoryList();
  if (activeTab === 'requests') renderRequestList();
  if (selectedCatId) renderActiveChat();
}

function updateAppIconBadge(unread) {
  if (store.isDemo) return;
  try {
    window.NabeAndroid?.updateUnreadCount?.(unread, '');
  } catch {
    // Ignore bridge errors
  }
  try {
    if (unread > 0) {
      if (typeof navigator.setAppBadge === 'function') {
        navigator.setAppBadge(unread).catch(() => {});
      }
    } else if (typeof navigator.clearAppBadge === 'function') {
      navigator.clearAppBadge().catch(() => {});
    }
  } catch {
    // Ignore on browsers that do not support Badging API
  }
}

function renderBadges() {
  const unread = store.getTotalUnreadCount();
  el.navUnreadBadge.textContent = unread > 99 ? '99+' : String(unread);
  el.navUnreadBadge.classList.toggle('hidden', unread === 0);

  el.countUnreadChip.textContent = unread > 99 ? '99+' : String(unread);
  el.countUnreadChip.classList.toggle('hidden', unread === 0);

  updateAppIconBadge(unread);

  const pendingReq = store.getPendingQueueCount();
  el.navQueueBadge.textContent = String(pendingReq);
  el.navQueueBadge.classList.toggle('hidden', pendingReq === 0);
}

function renderChatList() {
  const q = trNorm(searchQuery);
  let cats = store.getSortedCategories();

  if (activeFilter === 'unread') {
    cats = cats.filter((c) => (c.unreadCount || 0) > 0);
  } else if (activeFilter === 'candidate') {
    cats = cats.filter((c) => c.status === 'candidate');
  } else if (activeFilter === 'starred') {
    cats = cats.filter((c) => (c.starredCount || 0) > 0);
  }

  if (q && activeTab === 'chats') {
    cats = cats.filter((c) => trNorm(c.name).includes(q) || trNorm(c.lastPreview).includes(q));
  }

  if (cats.length === 0) {
    const emptyTitle =
      store.categories.length === 0 ? 'Henüz sohbet yok' : 'Sonuç bulunamadı';
    const emptyDesc =
      store.categories.length === 0
        ? 'Yeni nabeler geldiğinde kategoriler burada görünecek.'
        : 'Aramayı veya filtreyi temizleyin.';
    el.chatList.innerHTML = `
      <div class="empty-state">
        <div class="empty-emblem">N</div>
        <h3>${emptyTitle}</h3>
        <p>${emptyDesc}</p>
      </div>
    `;
    return;
  }

  el.chatList.innerHTML = cats
    .map((c) => {
      const isCandidate = c.status === 'candidate';
      const hasUnread = (c.unreadCount || 0) > 0;
      const isSelected = c.id === selectedCatId;
      return `
        <button type="button" class="chat-row ${hasUnread ? 'has-unread' : ''} ${isSelected ? 'selected' : ''}" data-cat-id="${esc(c.id)}" role="listitem">
          <div class="chat-row-top">
            <span class="chat-row-name">${esc(c.name)}</span>
            <span class="chat-row-time">${esc(formatListDate(c.lastMessageAt || c.createdAt))}</span>
          </div>
          <div class="chat-row-bottom">
            <span class="chat-row-preview">${esc(c.lastPreview || '')}</span>
            <span class="chat-row-badges">
              ${isCandidate ? '<span class="candidate-tag">Yeni</span>' : ''}
              ${hasUnread ? `<span class="unread-pill">${c.unreadCount}</span>` : `<span class="liked-mini">${c.likedCount || 0}</span>`}
            </span>
          </div>
        </button>
      `;
    })
    .join('');

  fitChatListRows();
}

const BASE_CHAT_ROW_PY = 13;
const MIN_CHAT_ROW_PY = 10.5;
const MAX_CHAT_ROW_PY = 22;

function fitChatListRows({ force = false } = {}) {
  if (activeTab !== 'chats') return;
  if (!force && el.chatList.scrollTop > 0 && el.chatList.style.getPropertyValue('--chat-row-py')) {
    return;
  }

  const H = el.chatList.clientHeight;
  if (H <= 0) return;

  const rows = el.chatList.querySelectorAll('.chat-row');
  if (rows.length === 0) {
    el.chatList.style.removeProperty('--chat-row-py');
    return;
  }

  const cs = getComputedStyle(rows[0]);
  const curPad =
    (parseFloat(cs.paddingTop) || BASE_CHAT_ROW_PY) +
    (parseFloat(cs.paddingBottom) || BASE_CHAT_ROW_PY);

  const contentHeights = [];
  let totalBase = 0;
  for (let i = 0; i < rows.length; i++) {
    const ch = Math.max(0, rows[i].getBoundingClientRect().height - curPad);
    contentHeights.push(ch);
    totalBase += ch + 2 * BASE_CHAT_ROW_PY;
    if (totalBase > H + 300) break;
  }

  // If all chats fit comfortably without scrolling, keep default padding
  if (contentHeights.length === rows.length && totalBase <= H) {
    el.chatList.style.setProperty('--chat-row-py', `${BASE_CHAT_ROW_PY}px`);
    return;
  }

  // Pick row count k so S_k(p) = sum(c_1..c_k) + 2*k*p === H:
  // row k finishes with full symmetric bottom padding p above the bottom nav,
  // and row k+1 starts at H (its text starts at H + p, fully hidden until scrolled).
  let bestPad = null;
  let bestDist = Infinity;
  let cumContent = 0;

  for (let k = 1; k <= contentHeights.length; k++) {
    cumContent += contentHeights[k - 1];
    const p = (H - cumContent) / (2 * k);
    if (p >= MIN_CHAT_ROW_PY && p <= MAX_CHAT_ROW_PY) {
      const dist = Math.abs(p - BASE_CHAT_ROW_PY);
      if (dist < bestDist) {
        bestDist = dist;
        bestPad = p;
      }
    }
    if (cumContent + 2 * k * MIN_CHAT_ROW_PY > H) break;
  }

  // Fallback for very short viewports: push the next row's text strictly below H
  if (bestPad === null) {
    cumContent = 0;
    for (let k = 1; k <= contentHeights.length; k++) {
      cumContent += contentHeights[k - 1];
      const pHideNext = (H + 2 - cumContent) / (2 * k + 1);
      if (pHideNext >= MIN_CHAT_ROW_PY && pHideNext <= MAX_CHAT_ROW_PY) {
        bestPad = pHideNext;
        break;
      }
    }
  }

  const finalPad = bestPad !== null ? Number(bestPad.toFixed(2)) : BASE_CHAT_ROW_PY;
  const nextVal = `${finalPad}px`;
  if (el.chatList.style.getPropertyValue('--chat-row-py') !== nextVal) {
    el.chatList.style.setProperty('--chat-row-py', nextVal);
  }
}

let lastChatMessagesHtml = '';

async function openCategoryChat(catId, { pushHistory = true } = {}) {
  const cat = store.getCategory(catId);
  if (!cat) return;

  selectedCatId = catId;
  starFilterOnly = false;
  lastChatMessagesHtml = '';
  el.app.classList.add('chat-open');
  el.chatEmptyDesktop.classList.add('hidden');
  el.chatActiveView.classList.remove('hidden');

  if (pushHistory && window.innerWidth < 860) {
    history.pushState({ nabeChat: catId }, '');
  }

  renderChatList();
  renderChatHeader(cat);

  if (store.chats.has(catId)) {
    renderActiveChat({ scrollToNew: true });
    store.loadChat(catId);
  } else {
    el.chatMessages.innerHTML = '<div class="empty-state"><p>Yükleniyor…</p></div>';
    await store.loadChat(catId);
    renderActiveChat({ scrollToNew: true });
  }
}

function closeCategoryChat({ fromPopState = false } = {}) {
  selectedCatId = null;
  starFilterOnly = false;
  lastChatMessagesHtml = '';
  el.app.classList.remove('chat-open');
  el.chatActiveView.classList.add('hidden');
  el.chatEmptyDesktop.classList.remove('hidden');
  renderChatList();

  if (!fromPopState && window.innerWidth < 860 && history.state?.nabeChat) {
    history.back();
  }
}

function renderChatHeader(cat) {
  const isCandidate = cat.status === 'candidate';
  el.chatHeaderTitle.textContent = cat.name;

  const parts = [];
  if (isCandidate) parts.push('Yeni kategori adayı');
  else parts.push(`${cat.likedCount || 0} beğenilen`);
  if ((cat.unreadCount || 0) > 0) parts.push(`${cat.unreadCount} yeni`);
  if ((cat.starredCount || 0) > 0) parts.push(`${cat.starredCount} yıldızlı`);
  el.chatHeaderSub.textContent = parts.join(' · ');

  el.btnChatStarFilter.innerHTML = starFilterOnly ? WP_ICONS.starSvg : WP_ICONS.starOutlineSvg;
  el.btnChatStarFilter.classList.toggle('active', starFilterOnly);
  el.btnChatStarFilter.classList.toggle('hidden', (cat.starredCount || 0) === 0 && !starFilterOnly);
  el.btnChatExport.classList.toggle('hidden', (cat.likedCount || 0) === 0);
}

function renderActiveChat({ scrollToNew = false } = {}) {
  const cat = store.getCategory(selectedCatId);
  if (!cat) {
    closeCategoryChat({ fromPopState: true });
    return;
  }

  renderChatHeader(cat);
  const chat = store.chats.get(selectedCatId);
  if (!chat) return;

  const allMsgs = chat.messages || [];
  const visibleMsgs = starFilterOnly
    ? allMsgs.filter((m) => m.status === 'liked' && m.starred)
    : allMsgs.filter((m) => m.status === 'liked' || m.status === 'unread');

  const chunks = [];

  if (visibleMsgs.length === 0) {
    chunks.push(`<div class="empty-state"><p>Bu görünümde nabe yok.</p></div>`);
  }

  for (const m of visibleMsgs) {
    if (m.status === 'liked') {
      chunks.push(`
        <article class="msg-wrap liked" data-msg-id="${esc(m.id)}">
          <div class="msg-bubble" data-liked-bubble="${esc(m.id)}">
            <div class="msg-text">${esc(m.text)}</div>
            <div class="msg-liked-footer">
              ${m.starred ? `<span class="msg-star-icon" aria-label="Yıldızlı">${WP_ICONS.starSvg}</span>` : ''}
              <button type="button" class="msg-more-btn" data-msg-menu="${esc(m.id)}" aria-label="Nabe seçenekleri">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
              </button>
            </div>
          </div>
        </article>
      `);
    } else if (m.status === 'unread') {
      chunks.push(`
        <article class="msg-wrap unread" data-msg-id="${esc(m.id)}">
          <div class="msg-bubble">
            <div class="msg-text">${esc(m.text)}</div>
            <div class="msg-action-footer">
              <button type="button" class="symbol-btn pass-symbol" data-action="pass" data-msg-id="${esc(m.id)}" aria-label="Geç">
                ${WP_ICONS.passSvg}
              </button>
              <button type="button" class="symbol-btn like-symbol" data-action="like" data-msg-id="${esc(m.id)}" aria-label="Beğen">
                ${WP_ICONS.likeOutlineSvg}
              </button>
            </div>
          </div>
        </article>
      `);
    }
  }

  const nextHtml = chunks.join('');
  if (!scrollToNew && nextHtml === lastChatMessagesHtml) {
    return;
  }

  const prevScroll = el.chatMessages.scrollTop;
  el.chatMessages.innerHTML = nextHtml;
  lastChatMessagesHtml = nextHtml;

  if (scrollToNew) {
    const firstUnread = el.chatMessages.querySelector('.msg-wrap.unread');
    if (firstUnread) {
      firstUnread.scrollIntoView({ behavior: 'auto', block: 'start' });
    } else {
      el.chatMessages.scrollTop = el.chatMessages.scrollHeight;
    }
  } else {
    el.chatMessages.scrollTop = prevScroll;
  }
}

const COPY_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
const CHECK_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

function formatInputDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function getInputSourceLabel(item) {
  if (item.title) return item.title;
  if (item.sourceKind === 'queue') return 'İstek';
  if (item.sourceKind === 'source') return 'Zamanlı Kaynak';
  return 'Girdi';
}

function renderInputsList() {
  const q = trNorm(searchQuery);
  let items = store.getAllLoadedInputs();
  if (q && activeTab === 'inputs') {
    items = items.filter((i) => {
      if (trNorm(i.seed).includes(q) || trNorm(i.title).includes(q)) return true;
      return (i.categories || []).some((c) => trNorm(c.name).includes(q));
    });
  }

  el.inputsSummary.textContent =
    items.length > 0 ? `${items.length} girdi` : 'Üretilen nabelerin girdileri burada yer alır';

  const hasMoreMonths = store.loadedInputMonths < store.inputsIndex.length;
  el.btnLoadMoreInputs.classList.toggle('hidden', !hasMoreMonths);

  if (items.length === 0) {
    el.inputsList.innerHTML = `
      <div class="empty-state">
        <h3>Henüz girdi yok</h3>
        <p>Nabeler üretildikçe kaynak girdileri burada rahatça okuyabileceğiniz şekilde birikir.</p>
      </div>
    `;
    return;
  }

  el.inputsList.innerHTML = items
    .map((item) => {
      const label = getInputSourceLabel(item);
      return `
        <button type="button" class="input-card" data-input-id="${esc(item.id)}">
          <div class="input-card-top">
            <span class="input-source-tag">${esc(label)}</span>
            <span class="input-card-date">${esc(formatListDate(item.createdAt))}</span>
          </div>
          <div class="input-card-text">${esc(item.seed)}</div>
        </button>
      `;
    })
    .join('');
}

function openInputReader(item, { pushHistory = true } = {}) {
  if (!item) return;
  activeReaderInput = item;
  inputReaderOpen = true;

  el.inputReaderTitle.textContent = getInputSourceLabel(item);
  clearTimeout(copyResetTimer);
  el.btnInputCopy.innerHTML = COPY_SVG;
  el.btnInputCopy.style.color = '';

  const dateText = formatInputDate(item.createdAt);
  const cats = Array.isArray(item.categories) ? item.categories : [];

  const metaParts = [];
  if (dateText) metaParts.push(`<span>${esc(dateText)}</span>`);

  let catsHtml = '';
  if (cats.length > 0) {
    const chips = cats
      .map((c) => {
        const liveCat = store.getCategory(c.id);
        if (liveCat) {
          return `
            <button type="button" class="input-cat-chip" data-open-cat="${esc(liveCat.id)}">
              <span>${esc(liveCat.name)}</span>
              <span class="liked-mini">${liveCat.unreadCount ? `${liveCat.unreadCount} yeni` : `${liveCat.likedCount || 0}`}</span>
            </button>
          `;
        }
        return `
          <div class="input-cat-chip inactive">
            <span>${esc(c.name)}</span>
          </div>
        `;
      })
      .join('');

    catsHtml = `
      <div class="input-reader-cats">
        <span class="input-reader-cats-label">Bu Girdiden Doğan Kategoriler</span>
        <div class="input-cat-list">${chips}</div>
      </div>
    `;
  }

  el.inputReaderBody.innerHTML = `
    ${metaParts.length > 0 ? `<div class="input-reader-meta">${metaParts.join('')}</div>` : ''}
    <article class="input-reader-text">${esc(item.seed)}</article>
    ${catsHtml}
  `;

  el.inputReaderBody.scrollTop = 0;
  el.inputReaderScreen.classList.remove('hidden');

  if (pushHistory) {
    history.pushState({ nabeInputReader: item.id }, '');
  }
}

function closeInputReader({ fromPopState = false } = {}) {
  if (!inputReaderOpen) return;
  inputReaderOpen = false;
  activeReaderInput = null;
  clearTimeout(copyResetTimer);
  el.inputReaderScreen.classList.add('hidden');
  el.inputReaderBody.innerHTML = '';
  if (!fromPopState && history.state?.nabeInputReader) {
    history.back();
  }
}

function renderHistoryList() {
  const q = trNorm(searchQuery);
  let items = store.getAllLoadedHistoryItems();
  if (q && activeTab === 'history') {
    items = items.filter(
      (i) => trNorm(i.text).includes(q) || trNorm(i.originalCategoryName).includes(q)
    );
  }

  el.historySummary.textContent =
    items.length > 0 ? `${items.length} geçilmiş nabe` : 'Geçilen nabeler burada saklanır';

  const hasMoreMonths = store.loadedHistoryMonths < store.historyIndex.length;
  el.btnLoadMoreHistory.classList.toggle('hidden', !hasMoreMonths);

  if (items.length === 0) {
    el.historyList.innerHTML = `
      <div class="empty-state">
        <h3>Geçmiş boş</h3>
        <p>Geçtiğiniz nabeler burada saklanır ve dilerseniz sonradan kurtarabilirsiniz.</p>
      </div>
    `;
    return;
  }

  el.historyList.innerHTML = items
    .map(
      (item) => `
      <article class="history-card">
        <div class="history-text">${esc(item.text)}</div>
        <div class="history-footer">
          <div class="history-meta">
            <span class="history-cat">${esc(item.originalCategoryName || 'Kategori yok')}</span>
          </div>
          <button type="button" class="rescue-btn" data-rescue-month="${esc(item._month)}" data-rescue-id="${esc(item.id)}">Kurtar</button>
        </div>
      </article>
    `
    )
    .join('');
}

function renderRequestList() {
  const q = trNorm(searchQuery);
  let items = store.queue.items || [];
  if (q && activeTab === 'requests') {
    items = items.filter((r) => trNorm(r.seed).includes(q));
  }

  if (items.length === 0) {
    el.requestList.innerHTML = `
      <div class="empty-state">
        <h3>Henüz istek yok</h3>
      </div>
    `;
    return;
  }

  el.requestList.innerHTML = items
    .map((req) => {
      const isPending = req.status === 'pending';
      return `
        <article class="request-card">
          <div class="request-top">
            <span class="status-pill ${isPending ? 'pending' : 'done'}">${isPending ? 'Bekliyor' : `Üretildi (${req.generatedCount || req.count})`}</span>
            <span class="history-date">${esc(formatListDate(req.createdAt))}</span>
          </div>
          <div class="request-seed">${esc(req.seed)}</div>
          <div class="request-foot">
            <span>${req.count} adet nabe</span>
            ${isPending ? `<button type="button" class="danger-text-btn" data-delete-req="${esc(req.id)}">İptal Et</button>` : ''}
          </div>
        </article>
      `;
    })
    .join('');
}

// ============================================================================
// Sheets (Nabe Actions, Move, Rename, Export, New Request)
// ============================================================================

function openLikedMessageSheet(catId, msgId) {
  const chat = store.chats.get(catId);
  const msg = chat?.messages?.find((m) => m.id === msgId);
  if (!msg) return;

  openSheet(`
    <h3 class="sheet-title">Nabe Yönetimi</h3>
    <p class="sheet-subtitle">${esc(msg.text.slice(0, 120))}${msg.text.length > 120 ? '…' : ''}</p>
    <div class="sheet-action-list">
      <button type="button" class="sheet-action-btn star" id="act-star">
        ${msg.starred ? WP_ICONS.starSvg : WP_ICONS.starOutlineSvg}
        <span>${msg.starred ? 'Yıldızı Kaldır' : 'Yıldızla'}</span>
      </button>
      <button type="button" class="sheet-action-btn" id="act-copy">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
        <span>Metni Kopyala</span>
      </button>
      <button type="button" class="sheet-action-btn" id="act-move">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        <span>Başka Kategoriye Taşı</span>
      </button>
      <button type="button" class="sheet-action-btn danger" id="act-remove">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
        <span>Geçmişe Gönder</span>
      </button>
    </div>
  `);

  document.getElementById('act-star').addEventListener('click', async () => {
    await store.toggleStar(catId, msgId);
    closeSheet();
  });

  document.getElementById('act-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(msg.text);
    } catch {
      // ignore
    }
    closeSheet();
  });

  document.getElementById('act-move').addEventListener('click', () => {
    openCategoryPickerSheet({
      title: 'Başka Kategoriye Taşı',
      excludeCatId: catId,
      onSelect: async ({ targetCatId, newCategoryName }) => {
        const res = await store.moveMessage(catId, msgId, { targetCatId, newCategoryName });
        closeSheet();
        if (res?.fromRemoved) closeCategoryChat({ fromPopState: true });
      }
    });
  });

  document.getElementById('act-remove').addEventListener('click', async () => {
    closeSheet();
    const res = await store.passMessage(catId, msgId, 'removed_from_liked');
    if (res?.categoryRemoved) closeCategoryChat({ fromPopState: true });
  });
}

function openCategoryPickerSheet({ title, excludeCatId = null, originalCatName = null, onOriginal = null, onSelect }) {
  const activeCats = store
    .getSortedCategories()
    .filter((c) => c.id !== excludeCatId && c.status === 'active');

  openSheet(`
    <h3 class="sheet-title">${esc(title)}</h3>
    <div class="form-stack">
      ${
        originalCatName && onOriginal
          ? `<button type="button" class="primary-btn full" id="btn-pick-original">Orijinal Kategorisine Al</button>
             <p class="sheet-subtitle" style="margin:0;text-align:center;">${esc(originalCatName)}</p>`
          : ''
      }
      <input type="search" id="picker-search" class="text-input" placeholder="Mevcut kategorilerde ara…">
      <div class="picker-list" id="picker-list"></div>
      <div class="field-label">
        <span>Veya yeni spesifik kategori oluştur</span>
        <div style="display:flex;gap:8px;">
          <input type="text" id="picker-new-name" class="text-input" placeholder="Yeni kategori adı…">
          <button type="button" id="btn-picker-create" class="secondary-btn">Ekle</button>
        </div>
      </div>
      <div class="form-error hidden" id="picker-error"></div>
    </div>
  `);

  const listEl = document.getElementById('picker-list');
  const searchEl = document.getElementById('picker-search');
  const errEl = document.getElementById('picker-error');

  const drawList = (filterText = '') => {
    const q = trNorm(filterText);
    const filtered = q ? activeCats.filter((c) => trNorm(c.name).includes(q)) : activeCats;
    if (filtered.length === 0) {
      listEl.innerHTML = '<p class="muted-text" style="text-align:center;padding:8px 0;">Eşleşen aktif kategori yok.</p>';
      return;
    }
    listEl.innerHTML = filtered
      .map(
        (c) => `
        <button type="button" class="picker-item" data-pick-id="${esc(c.id)}">
          <span>${esc(c.name)}</span>
          <span class="liked-mini">${c.likedCount || 0}</span>
        </button>
      `
      )
      .join('');
  };

  drawList();
  searchEl.addEventListener('input', () => drawList(searchEl.value));

  listEl.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-pick-id]');
    if (!btn) return;
    try {
      await onSelect({ targetCatId: btn.dataset.pickId, newCategoryName: null });
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });

  document.getElementById('btn-picker-create').addEventListener('click', async () => {
    const name = document.getElementById('picker-new-name').value.trim();
    if (!name) {
      errEl.textContent = 'Lütfen yeni kategori adını yazın.';
      errEl.classList.remove('hidden');
      return;
    }
    try {
      await onSelect({ targetCatId: null, newCategoryName: name });
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });

  const origBtn = document.getElementById('btn-pick-original');
  if (origBtn && onOriginal) {
    origBtn.addEventListener('click', async () => {
      await onOriginal();
    });
  }
}

function openRenameCategorySheet(catId) {
  const cat = store.getCategory(catId);
  if (!cat) return;

  openSheet(`
    <h3 class="sheet-title">Kategori Adını Düzenle</h3>
    <form id="rename-form" class="form-stack">
      <label class="field-label">
        <span>Spesifik Kategori Adı</span>
        <textarea id="rename-input" class="text-area sm" required>${esc(cat.name)}</textarea>
      </label>
      <div class="form-error hidden" id="rename-error"></div>
      <div class="btn-row">
        <button type="button" class="secondary-btn" id="btn-rename-cancel">Vazgeç</button>
        <button type="submit" class="primary-btn">Kaydet</button>
      </div>
    </form>
  `);

  document.getElementById('btn-rename-cancel').addEventListener('click', closeSheet);
  document.getElementById('rename-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = document.getElementById('rename-input').value;
    const errEl = document.getElementById('rename-error');
    try {
      await store.renameCategory(catId, val);
      closeSheet();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });
}

function openExportOrDownload(catId) {
  const cat = store.getCategory(catId);
  if (!cat || (cat.likedCount || 0) === 0) return;

  if ((cat.starredCount || 0) === 0) {
    store.exportCategoryTxt(catId, { starredOnly: false });
    return;
  }

  openSheet(`
    <h3 class="sheet-title">.txt Olarak İndir</h3>
    <p class="sheet-subtitle">${esc(cat.name)}</p>
    <div class="sheet-action-list">
      <button type="button" class="sheet-action-btn" id="exp-all">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        <span>Tüm Beğenilenler (${cat.likedCount})</span>
      </button>
      <button type="button" class="sheet-action-btn star" id="exp-star">
        ${WP_ICONS.starSvg}
        <span>Sadece Yıldızlılar (${cat.starredCount})</span>
      </button>
    </div>
  `);

  document.getElementById('exp-all').addEventListener('click', async () => {
    await store.exportCategoryTxt(catId, { starredOnly: false });
    closeSheet();
  });

  document.getElementById('exp-star').addEventListener('click', async () => {
    await store.exportCategoryTxt(catId, { starredOnly: true });
    closeSheet();
  });
}

function openChatOverflowSheet(catId) {
  const cat = store.getCategory(catId);
  if (!cat) return;

  openSheet(`
    <h3 class="sheet-title">Kategori Seçenekleri</h3>
    <p class="sheet-subtitle">${esc(cat.name)}</p>
    <div class="sheet-action-list">
      <button type="button" class="sheet-action-btn" id="chat-act-rename">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        <span>Kategori Adını Düzenle</span>
      </button>
      ${
        (cat.likedCount || 0) > 0
          ? `<button type="button" class="sheet-action-btn" id="chat-act-export">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span>Metin Dosyası (.txt) İndir</span>
            </button>`
          : ''
      }
      <button type="button" class="sheet-action-btn" id="chat-act-refresh">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
        <span>Bu Sohbeti Yenile</span>
      </button>
    </div>
  `);

  document.getElementById('chat-act-rename').addEventListener('click', () => openRenameCategorySheet(catId));
  document.getElementById('chat-act-export')?.addEventListener('click', () => openExportOrDownload(catId));
  document.getElementById('chat-act-refresh').addEventListener('click', async () => {
    closeSheet();
    await store.loadChat(catId, { forceRemote: true });
    renderActiveChat();
  });
}

function closeNewRequestScreen({ fromPopState = false } = {}) {
  if (!requestOpen) return;
  requestOpen = false;
  el.requestScreen.classList.add('hidden');
  el.requestBody.innerHTML = '';
  if (!fromPopState && history.state?.nabeRequest) {
    history.back();
  }
}

el.btnRequestBack.addEventListener('click', () => closeNewRequestScreen());

function openNewRequestScreen({ pushHistory = true } = {}) {
  let count = store.queue.defaultCount || DEFAULT_COUNT;
  const promptVal = store.queue.defaultPrompt || DEFAULT_PROMPT;

  requestOpen = true;
  el.requestBody.innerHTML = `
    <form id="req-form" class="form-stack" style="padding-top:8px;">
      <label class="field-label">
        <span>Girdi</span>
        <textarea id="req-seed" class="text-area" required></textarea>
      </label>

      <div class="field-label">
        <span>Adet</span>
        <div class="count-row">
          <div class="stepper">
            <button type="button" class="stepper-btn" id="cnt-minus">−</button>
            <span class="stepper-val" id="cnt-val">${count}</span>
            <button type="button" class="stepper-btn" id="cnt-plus">+</button>
          </div>
          <div class="quick-chips">
            <button type="button" class="mini-chip ${count === 10 ? 'active' : ''}" data-qcnt="10">10</button>
            <button type="button" class="mini-chip ${count === 20 ? 'active' : ''}" data-qcnt="20">20</button>
            <button type="button" class="mini-chip ${count === 30 ? 'active' : ''}" data-qcnt="30">30</button>
          </div>
        </div>
      </div>

      <label class="field-label">
        <span>Prompt</span>
        <textarea id="req-prompt" class="text-area sm">${esc(promptVal)}</textarea>
      </label>

      <div class="form-error hidden" id="req-error"></div>
      <button type="submit" class="primary-btn full">Gönder</button>
    </form>
  `;

  el.requestBody.scrollTop = 0;
  el.requestScreen.classList.remove('hidden');
  if (pushHistory) {
    history.pushState({ nabeRequest: true }, '');
  }

  const cntEl = document.getElementById('cnt-val');
  const syncCountUI = () => {
    cntEl.textContent = String(count);
    el.requestBody.querySelectorAll('[data-qcnt]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.qcnt) === count);
    });
  };

  document.getElementById('cnt-minus').addEventListener('click', () => {
    count = Math.max(1, count - 5);
    syncCountUI();
  });
  document.getElementById('cnt-plus').addEventListener('click', () => {
    count = Math.min(100, count + 5);
    syncCountUI();
  });
  el.requestBody.querySelectorAll('[data-qcnt]').forEach((b) => {
    b.addEventListener('click', () => {
      count = Number(b.dataset.qcnt);
      syncCountUI();
    });
  });

  document.getElementById('req-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const seed = document.getElementById('req-seed').value;
    const prompt = document.getElementById('req-prompt').value;
    const errEl = document.getElementById('req-error');
    try {
      await store.addQueueRequest({ seed, count, prompt });
      closeNewRequestScreen();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });
}

// ============================================================================
// Event Wiring
// ============================================================================

el.navItems.forEach((btn) => {
  btn.addEventListener('click', async () => {
    const tab = btn.dataset.tab;
    if (tab === activeTab) return;
    activeTab = tab;

    el.navItems.forEach((n) => n.classList.toggle('active', n.dataset.tab === tab));
    el.tabChats.classList.toggle('active', tab === 'chats');
    el.tabInputs.classList.toggle('active', tab === 'inputs');
    el.tabHistory.classList.toggle('active', tab === 'history');
    el.tabRequests.classList.toggle('active', tab === 'requests');

    if (tab === 'chats') el.brandTitle.textContent = 'Nabe';
    else if (tab === 'inputs') el.brandTitle.textContent = 'Girdiler';
    else if (tab === 'history') el.brandTitle.textContent = 'Geçmiş';
    else el.brandTitle.textContent = 'İstekler';

    if (tab === 'inputs' && store.loadedInputMonths === 0 && store.inputsIndex.length > 0) {
      await store.loadInputsNextMonth();
    }
    if (tab === 'history' && store.loadedHistoryMonths === 0 && store.historyIndex.length > 0) {
      await store.loadHistoryNextMonth();
    }
    renderAll();
  });
});

el.btnLoadMoreInputs.addEventListener('click', async () => {
  await store.loadInputsNextMonth();
  renderInputsList();
});

el.inputsList.addEventListener('click', (e) => {
  const card = e.target.closest('[data-input-id]');
  if (!card) return;
  const id = card.dataset.inputId;
  const item = store.getAllLoadedInputs().find((i) => i.id === id);
  if (item) openInputReader(item);
});

el.btnInputReaderBack.addEventListener('click', () => closeInputReader());

el.btnInputCopy.addEventListener('click', async () => {
  if (!activeReaderInput?.seed) return;
  try {
    await navigator.clipboard.writeText(activeReaderInput.seed);
    clearTimeout(copyResetTimer);
    el.btnInputCopy.innerHTML = CHECK_SVG;
    el.btnInputCopy.style.color = 'var(--wp-green)';
    copyResetTimer = setTimeout(() => {
      el.btnInputCopy.innerHTML = COPY_SVG;
      el.btnInputCopy.style.color = '';
    }, 1200);
  } catch {
    // ignore clipboard errors
  }
});

el.inputReaderBody.addEventListener('click', (e) => {
  const chip = e.target.closest('[data-open-cat]');
  if (!chip) return;
  const catId = chip.dataset.openCat;
  if (!store.getCategory(catId)) return;
  closeInputReader({ fromPopState: true });
  openCategoryChat(catId);
});

el.chatFilters.addEventListener('click', (e) => {
  const chip = e.target.closest('.filter-chip');
  if (!chip) return;
  activeFilter = chip.dataset.filter;
  el.chatFilters.querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
  renderChatList();
});

el.searchInput.addEventListener('input', () => {
  searchQuery = el.searchInput.value;
  el.btnClearSearch.classList.toggle('hidden', !searchQuery);
  renderAll();
});

el.btnClearSearch.addEventListener('click', () => {
  searchQuery = '';
  el.searchInput.value = '';
  el.btnClearSearch.classList.add('hidden');
  el.searchInput.focus();
  renderAll();
});

let lastAutoSyncAt = Date.now();
async function autoSyncOnResume() {
  if (settingsOpen) renderSettingsBody(false);
  if (store.isDemo || !store.token) return;
  const now = Date.now();
  if (now - lastAutoSyncAt < 20000) return;
  lastAutoSyncAt = now;
  await store.refreshFromRemote();
  if (selectedCatId) await store.loadChat(selectedCatId, { forceRemote: true });
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') autoSyncOnResume();
});
window.addEventListener('nabe-native-resume', () => {
  autoSyncOnResume();
});

el.btnOpenSettings.addEventListener('click', () => openSettingsScreen());

el.chatList.addEventListener('click', (e) => {
  const row = e.target.closest('.chat-row');
  if (!row) return;
  openCategoryChat(row.dataset.catId);
});

el.btnChatBack.addEventListener('click', () => closeCategoryChat());
el.btnChatTitleArea.addEventListener('click', () => {
  if (selectedCatId) openRenameCategorySheet(selectedCatId);
});
el.btnChatStarFilter.addEventListener('click', () => {
  starFilterOnly = !starFilterOnly;
  renderActiveChat();
});
el.btnChatExport.addEventListener('click', () => {
  if (selectedCatId) openExportOrDownload(selectedCatId);
});
el.btnChatMenu.addEventListener('click', () => {
  if (selectedCatId) openChatOverflowSheet(selectedCatId);
});

// Instant Like (directly moves to user side) & Instant Pass
el.chatMessages.addEventListener('click', async (e) => {
  const likeBtn = e.target.closest('[data-action="like"]');
  if (likeBtn && selectedCatId) {
    await store.likeMessage(selectedCatId, likeBtn.dataset.msgId);
    return;
  }

  const passBtn = e.target.closest('[data-action="pass"]');
  if (passBtn && selectedCatId) {
    const res = await store.passMessage(selectedCatId, passBtn.dataset.msgId, 'passed');
    if (res?.categoryRemoved) {
      closeCategoryChat({ fromPopState: true });
    }
    return;
  }

  const menuBtn = e.target.closest('[data-msg-menu]');
  if (menuBtn && selectedCatId) {
    openLikedMessageSheet(selectedCatId, menuBtn.dataset.msgMenu);
  }
});

// Long-press on liked message bubbles
el.chatMessages.addEventListener('pointerdown', (e) => {
  const bubble = e.target.closest('[data-liked-bubble]');
  if (!bubble || e.target.closest('button')) return;
  clearTimeout(longPressTimer);
  const msgId = bubble.dataset.likedBubble;
  longPressTimer = setTimeout(() => {
    if (selectedCatId) openLikedMessageSheet(selectedCatId, msgId);
  }, 420);
});

['pointerup', 'pointercancel', 'pointermove'].forEach((evt) => {
  el.chatMessages.addEventListener(evt, () => clearTimeout(longPressTimer));
});

el.btnLoadMoreHistory.addEventListener('click', async () => {
  await store.loadHistoryNextMonth();
  renderHistoryList();
});

el.historyList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-rescue-id]');
  if (!btn) return;
  const month = btn.dataset.rescueMonth;
  const itemId = btn.dataset.rescueId;
  const bucket = store.historyMonths.get(month);
  const item = bucket?.items?.find((i) => i.id === itemId);
  if (!item) return;

  openCategoryPickerSheet({
    title: 'Nabeyi Kurtar ve Beğen',
    originalCatName: item.originalCategoryName,
    onOriginal: async () => {
      await store.rescueFromHistory(month, itemId, { useOriginal: true });
      closeSheet();
    },
    onSelect: async ({ targetCatId, newCategoryName }) => {
      await store.rescueFromHistory(month, itemId, { targetCatId, newCategoryName });
      closeSheet();
    }
  });
});

el.btnNewRequestInline.addEventListener('click', () => openNewRequestScreen());

el.requestList.addEventListener('click', async (e) => {
  const del = e.target.closest('[data-delete-req]');
  if (!del) return;
  await store.deleteQueueRequest(del.dataset.deleteReq);
});

el.setupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const token = el.setupTokenInput.value.trim();
  el.setupError.classList.add('hidden');
  el.btnSetupConnect.disabled = true;
  el.btnSetupConnect.textContent = 'Bağlanıyor…';
  try {
    await store.connectToken(token);
    el.setupTokenInput.value = '';
  } catch (err) {
    el.setupError.textContent = err.message || 'Bağlantı kurulamadı.';
    el.setupError.classList.remove('hidden');
  } finally {
    el.btnSetupConnect.disabled = false;
    el.btnSetupConnect.textContent = 'Bağlan ve Başlat';
  }
});

window.__nabeHandleBack = () => {
  if (!el.sheetBackdrop.classList.contains('hidden')) {
    closeSheet();
    return true;
  }
  if (inputReaderOpen) {
    closeInputReader();
    return true;
  }
  if (requestOpen) {
    closeNewRequestScreen();
    return true;
  }
  if (settingsOpen) {
    closeSettingsScreen();
    return true;
  }
  if (selectedCatId) {
    closeCategoryChat();
    return true;
  }
  return false;
};

window.addEventListener('popstate', () => {
  if (!el.sheetBackdrop.classList.contains('hidden')) {
    closeSheet();
    return;
  }
  if (inputReaderOpen) {
    closeInputReader({ fromPopState: true });
    return;
  }
  if (requestOpen) {
    closeNewRequestScreen({ fromPopState: true });
    return;
  }
  if (settingsOpen) {
    closeSettingsScreen({ fromPopState: true });
    return;
  }
  if (selectedCatId) {
    closeCategoryChat({ fromPopState: true });
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!el.sheetBackdrop.classList.contains('hidden')) closeSheet();
    else if (inputReaderOpen) closeInputReader();
    else if (requestOpen) closeNewRequestScreen();
    else if (settingsOpen) closeSettingsScreen();
  }
});

// ============================================================================
// Bootstrap & Service Worker
// ============================================================================

if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(() => fitChatListRows({ force: true })).observe(el.chatList);
} else {
  window.addEventListener('resize', () => fitChatListRows({ force: true }));
}

document.fonts?.ready?.then(() => fitChatListRows({ force: true }));

store.subscribe(renderAll);
store.init();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  });
}
