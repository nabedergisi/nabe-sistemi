/**
 * Nabe Sistemi — Authentic Classic WhatsApp UI Controller
 * Zero profile pictures • Thumbs-Up Like & Cross Pass SVGs • Swipe-Down Sheets • Silky Fluid Motion
 */

import { NabeStore, trNorm, DEFAULT_PROMPT, DEFAULT_COUNT } from './store.js';
import { WP_ICONS, THEMES, FONTS, FONT_SIZES } from './themes.js';

const store = new NabeStore();

// UI State
const TAB_ORDER = ['chats', 'history', 'requests'];
let activeTab = 'chats';
let activeFilter = 'all';
let searchOpen = false;
let searchQuery = '';
let selectedCatId = null;
let starFilterOnly = false;
let justPromotedMsgId = null;
let toastTimer = null;
let activeUndoFn = null;
let longPressTimer = null;
let sheetCloseTimer = null;

// DOM Refs
const el = {
  app: document.getElementById('app'),
  headerBrand: document.getElementById('header-brand'),
  headerActions: document.getElementById('header-actions'),
  searchBarWrap: document.getElementById('search-bar-wrap'),
  searchInput: document.getElementById('search-input'),
  btnOpenSearch: document.getElementById('btn-open-search'),
  btnCloseSearch: document.getElementById('btn-close-search'),
  btnClearSearch: document.getElementById('btn-clear-search'),
  btnOpenSettings: document.getElementById('btn-open-settings'),
  btnSync: document.getElementById('btn-sync'),
  syncLabel: document.getElementById('sync-label'),

  wpTabs: document.querySelectorAll('.wp-tab'),
  wpTabIndicator: document.getElementById('wp-tab-indicator'),
  navUnreadBadge: document.getElementById('nav-unread-badge'),
  navQueueBadge: document.getElementById('nav-queue-badge'),

  tabChats: document.getElementById('tab-chats'),
  tabHistory: document.getElementById('tab-history'),
  tabRequests: document.getElementById('tab-requests'),
  chatFilters: document.getElementById('chat-filters'),
  countUnreadChip: document.getElementById('count-unread-chip'),
  filterStarIcon: document.getElementById('filter-star-icon'),
  chatList: document.getElementById('chat-list'),
  historyList: document.getElementById('history-list'),
  historySummary: document.getElementById('history-summary'),
  btnLoadMoreHistory: document.getElementById('btn-load-more-history'),
  requestList: document.getElementById('request-list'),
  btnNewRequestInline: document.getElementById('btn-new-request-inline'),
  fabNewRequest: document.getElementById('fab-new-request'),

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

  setupOverlay: document.getElementById('setup-overlay'),
  setupForm: document.getElementById('setup-form'),
  setupTokenInput: document.getElementById('setup-token-input'),
  setupError: document.getElementById('setup-error'),
  btnSetupConnect: document.getElementById('btn-setup-connect'),

  sheetBackdrop: document.getElementById('sheet-backdrop'),
  sheetPanel: document.getElementById('sheet-panel'),
  sheetDragZone: document.getElementById('sheet-drag-zone'),
  sheetContent: document.getElementById('sheet-content'),

  toast: document.getElementById('toast'),
  toastText: document.getElementById('toast-text'),
  toastUndo: document.getElementById('toast-undo')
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

function formatRelTime(iso) {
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
  if (diffDays < 7) return d.toLocaleDateString('tr-TR', { weekday: 'short' });
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

function formatMsgTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return (
    d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) +
    ' · ' +
    d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
  );
}

// ============================================================================
// Toast & Smooth Swipe-Down Bottom Sheet
// ============================================================================

function showToast(message, undoFn = null, duration = 4500) {
  clearTimeout(toastTimer);
  activeUndoFn = undoFn;
  el.toastText.textContent = message;
  el.toastUndo.classList.toggle('hidden', !undoFn);
  el.toast.classList.remove('hidden');

  toastTimer = setTimeout(() => {
    el.toast.classList.add('hidden');
    activeUndoFn = null;
  }, undoFn ? Math.max(duration, 5500) : duration);
}

el.toastUndo.addEventListener('click', async () => {
  if (!activeUndoFn) return;
  const fn = activeUndoFn;
  activeUndoFn = null;
  el.toast.classList.add('hidden');
  clearTimeout(toastTimer);
  await fn();
  if (selectedCatId) {
    requestAnimationFrame(() => {
      el.chatMessages.scrollTo({ top: el.chatMessages.scrollHeight, behavior: 'smooth' });
    });
  }
  showToast('İşlem geri alındı');
});

function openSheet(html) {
  clearTimeout(sheetCloseTimer);
  el.sheetContent.innerHTML = html;
  el.sheetContent.scrollTop = 0;
  el.sheetPanel.classList.remove('dragging');
  el.sheetPanel.style.transform = '';
  el.sheetBackdrop.style.opacity = '';
  el.sheetBackdrop.classList.remove('hidden', 'open');
  el.sheetBackdrop.setAttribute('aria-hidden', 'false');

  // Double rAF guarantees smooth slide-up from translate3d(0, 100%, 0) every time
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
  }, 390);
}

el.sheetBackdrop.addEventListener('click', (e) => {
  if (e.target === el.sheetBackdrop) closeSheet();
});

// True Finger-Tracking Swipe-Down-To-Close Gesture for ALL Sheets (including Ayarlar)
(function bindSheetSwipeDown() {
  let dragging = false;
  let startY = 0;
  let startTime = 0;
  let currentDy = 0;
  let allowFromContent = false;

  const canStart = (target) => {
    if (el.sheetDragZone.contains(target)) return true;
    // Allow dragging down from inside sheet content when scrolled to top (and not on an input/textarea)
    if (target.closest('input, textarea, select')) return false;
    return el.sheetContent.scrollTop <= 1;
  };

  const onStart = (clientY, target) => {
    if (!el.sheetBackdrop.classList.contains('open')) return;
    if (!canStart(target)) return;
    allowFromContent = !el.sheetDragZone.contains(target);
    dragging = true;
    startY = clientY;
    startTime = performance.now();
    currentDy = 0;
  };

  const onMove = (clientY, evt) => {
    if (!dragging) return;
    const dy = clientY - startY;
    // If dragging inside scrollable content and user swipes UP, let native scroll take over
    if (allowFromContent && dy < 0 && currentDy === 0) {
      dragging = false;
      return;
    }
    if (dy <= 0) {
      currentDy = 0;
      el.sheetPanel.style.transform = 'translate3d(0, 0, 0)';
      el.sheetBackdrop.style.opacity = '1';
      return;
    }
    if (evt && evt.cancelable) evt.preventDefault();
    if (!el.sheetPanel.classList.contains('dragging')) {
      el.sheetPanel.classList.add('dragging');
    }
    currentDy = dy;
    el.sheetPanel.style.transform = `translate3d(0, ${dy}px, 0)`;
    const fade = Math.max(0.15, 1 - dy / 360);
    el.sheetBackdrop.style.opacity = String(fade);
  };

  const onEnd = () => {
    if (!dragging) return;
    dragging = false;
    el.sheetPanel.classList.remove('dragging');

    const elapsed = Math.max(1, performance.now() - startTime);
    const velocity = currentDy / elapsed; // px/ms

    if (currentDy > 80 || (currentDy > 28 && velocity > 0.42)) {
      closeSheet();
    } else {
      el.sheetPanel.style.transform = '';
      el.sheetBackdrop.style.opacity = '';
    }
    currentDy = 0;
  };

  // Touch events (Android & iOS)
  el.sheetPanel.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) onStart(e.touches[0].clientY, e.target);
    },
    { passive: true }
  );
  el.sheetPanel.addEventListener(
    'touchmove',
    (e) => {
      if (dragging && e.touches.length === 1) onMove(e.touches[0].clientY, e);
    },
    { passive: false }
  );
  el.sheetPanel.addEventListener('touchend', onEnd, { passive: true });
  el.sheetPanel.addEventListener('touchcancel', onEnd, { passive: true });

  // Mouse pointer drag (Desktop & browser testing)
  el.sheetDragZone.addEventListener('mousedown', (e) => {
    onStart(e.clientY, e.target);
    const moveHandler = (ev) => onMove(ev.clientY, ev);
    const upHandler = () => {
      onEnd();
      window.removeEventListener('mousemove', moveHandler);
      window.removeEventListener('mouseup', upHandler);
    };
    window.addEventListener('mousemove', moveHandler);
    window.addEventListener('mouseup', upHandler);
  });
})();

// ============================================================================
// Render Functions
// ============================================================================

function renderAll() {
  if (el.filterStarIcon) el.filterStarIcon.innerHTML = WP_ICONS.starSvg;
  el.setupOverlay.classList.toggle('hidden', !store.needsSetup());
  renderSyncStatus();
  renderBadges();
  renderChatList();
  if (activeTab === 'history') renderHistoryList();
  if (activeTab === 'requests') renderRequestList();
  if (selectedCatId) renderActiveChat();
}

function renderSyncStatus() {
  el.btnSync.className = 'sync-pill';
  if (store.isDemo) {
    el.syncLabel.textContent = 'Önizleme';
    return;
  }
  if (!navigator.onLine || store.syncState === 'offline') {
    el.btnSync.classList.add('offline');
    el.syncLabel.textContent = store.pendingOps.length > 0 ? `Çevrimdışı (${store.pendingOps.length})` : 'Çevrimdışı';
  } else if (store.syncState === 'syncing') {
    el.btnSync.classList.add('syncing');
    el.syncLabel.textContent = 'Eşitleniyor…';
  } else if (store.syncState === 'error') {
    el.btnSync.classList.add('error');
    el.syncLabel.textContent = 'Hata';
  } else if (store.pendingOps.length > 0) {
    el.btnSync.classList.add('pending');
    el.syncLabel.textContent = `Bekliyor (${store.pendingOps.length})`;
  } else {
    el.syncLabel.textContent = 'Güncel';
  }
}

function renderBadges() {
  const unread = store.getTotalUnreadCount();
  el.navUnreadBadge.textContent = unread > 99 ? '99+' : String(unread);
  el.navUnreadBadge.classList.toggle('hidden', unread === 0);

  el.countUnreadChip.textContent = unread > 99 ? '99+' : String(unread);
  el.countUnreadChip.classList.toggle('hidden', unread === 0);

  const pendingReq = store.getPendingQueueCount();
  el.navQueueBadge.textContent = String(pendingReq);
  el.navQueueBadge.classList.toggle('hidden', pendingReq === 0);

  el.fabNewRequest.classList.toggle('hidden', activeTab !== 'chats');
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
      store.categories.length === 0
        ? 'Henüz kategori sohbeti yok'
        : 'Bu filtrede kategori bulunamadı';
    const emptyDesc =
      store.categories.length === 0
        ? 'Antigravity yeni nabeler gönderdiğinde her spesifik kategori burada bir sohbet olarak belirecek.'
        : 'Aramayı veya filtreyi temizleyerek tüm kategorileri görebilirsiniz.';
    el.chatList.innerHTML = `
      <div class="empty-state">
        <div class="empty-emblem">N</div>
        <h3>${emptyTitle}</h3>
        <p>${emptyDesc}</p>
      </div>
    `;
    return;
  }

  // Zero profile pictures — clean full-width Classic WhatsApp rows
  el.chatList.innerHTML = cats
    .map((c) => {
      const isCandidate = c.status === 'candidate';
      const hasUnread = (c.unreadCount || 0) > 0;
      const isSelected = c.id === selectedCatId;
      return `
        <button type="button" class="chat-row ${hasUnread ? 'has-unread' : ''} ${isSelected ? 'selected' : ''}" data-cat-id="${esc(c.id)}" role="listitem">
          <div class="chat-row-top">
            <span class="chat-row-name">${esc(c.name)}</span>
            <span class="chat-row-time">${esc(formatRelTime(c.lastMessageAt || c.createdAt))}</span>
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
}

async function openCategoryChat(catId, { pushHistory = true } = {}) {
  const cat = store.getCategory(catId);
  if (!cat) return;

  selectedCatId = catId;
  starFilterOnly = false;
  el.chatEmptyDesktop.classList.add('hidden');
  el.chatActiveView.classList.remove('hidden');

  if (pushHistory && window.innerWidth < 860) {
    history.pushState({ nabeChat: catId }, '');
  }

  renderChatList();
  renderChatHeader(cat);

  // Trigger smooth GPU slide-in on next animation frame
  requestAnimationFrame(() => {
    el.app.classList.add('chat-open');
  });

  if (!store.chats.has(catId)) {
    el.chatMessages.innerHTML = '<div class="empty-state"><p>Yükleniyor…</p></div>';
  }
  await store.loadChat(catId);
  renderActiveChat({ scrollToNew: true, animateEntrance: true });
}

function closeCategoryChat({ fromPopState = false } = {}) {
  el.app.classList.remove('chat-open');
  const closingId = selectedCatId;
  selectedCatId = null;
  starFilterOnly = false;
  renderChatList();

  if (window.innerWidth >= 860) {
    el.chatActiveView.classList.add('hidden');
    el.chatEmptyDesktop.classList.remove('hidden');
  } else {
    // Wait until slide-out finishes before hiding content so close is silky smooth
    setTimeout(() => {
      if (!selectedCatId && closingId) {
        el.chatActiveView.classList.add('hidden');
        el.chatEmptyDesktop.classList.remove('hidden');
      }
    }, 400);
  }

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

function renderActiveChat({ scrollToNew = false, animateEntrance = false } = {}) {
  const cat = store.getCategory(selectedCatId);
  if (!cat) {
    closeCategoryChat({ fromPopState: true });
    return;
  }

  renderChatHeader(cat);
  const chat = store.chats.get(selectedCatId);
  if (!chat) return;

  const allMsgs = chat.messages || [];
  let liked = allMsgs.filter((m) => m.status === 'liked');
  const unread = allMsgs.filter((m) => m.status === 'unread');
  if (starFilterOnly) liked = liked.filter((m) => m.starred);

  const chunks = [];
  let staggerIdx = 0;

  if (cat.status === 'candidate') {
    chunks.push(`
      <div class="candidate-banner">
        Yeni kategori adayı. En az bir nabeyi beğendiğinizde kategori resmen oluşur; hepsini geçerseniz hiç oluşturulmaz.
      </div>
    `);
  }

  if (liked.length === 0 && unread.length === 0) {
    chunks.push(`<div class="empty-state"><p>Bu görünümde nabe yok.</p></div>`);
  }

  for (const m of liked) {
    const isPromoted = justPromotedMsgId === m.id;
    const st = animateEntrance ? Math.min(staggerIdx++, 7) : 0;
    chunks.push(`
      <article class="msg-wrap liked ${isPromoted ? 'just-promoted' : ''}" style="--stagger:${st}" data-msg-id="${esc(m.id)}">
        <div class="msg-bubble" data-liked-bubble="${esc(m.id)}">
          <div class="msg-text">${esc(m.text)}</div>
          <div class="msg-meta">
            ${m.starred ? `<span class="msg-star-icon" aria-label="Yıldızlı">${WP_ICONS.starSvg}</span>` : ''}
            <span>${esc(formatMsgTime(m.reviewedAt || m.createdAt))}</span>
            <span class="msg-ticks" aria-hidden="true">${WP_ICONS.doubleCheckSvg}</span>
            <button type="button" class="msg-more-btn" data-msg-menu="${esc(m.id)}" aria-label="Nabe seçenekleri">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
            </button>
          </div>
        </div>
      </article>
    `);
  }

  if (unread.length > 0 && !starFilterOnly) {
    chunks.push(`<div class="unread-divider" id="unread-divider">${unread.length} okunmamış nabe</div>`);

    for (const m of unread) {
      const st = animateEntrance ? Math.min(staggerIdx++, 7) : 0;
      chunks.push(`
        <article class="msg-wrap unread" style="--stagger:${st}" data-msg-id="${esc(m.id)}">
          <div class="msg-bubble">
            <div class="msg-text">${esc(m.text)}</div>
            <div class="msg-action-footer">
              <button type="button" class="symbol-btn pass-symbol" data-action="pass" data-msg-id="${esc(m.id)}" aria-label="Geç">
                ${WP_ICONS.passSvg}
              </button>
              <span class="msg-time-inline">${esc(formatMsgTime(m.createdAt))}</span>
              <button type="button" class="symbol-btn like-symbol" data-action="like" data-msg-id="${esc(m.id)}" aria-label="Beğen">
                ${WP_ICONS.likeSvg}
              </button>
            </div>
          </div>
        </article>
      `);
    }
  }

  justPromotedMsgId = null;

  const prevScroll = el.chatMessages.scrollTop;
  el.chatMessages.innerHTML = chunks.join('');

  if (scrollToNew) {
    requestAnimationFrame(() => {
      const divider = document.getElementById('unread-divider');
      if (divider) {
        divider.scrollIntoView({ behavior: 'auto', block: 'start' });
      } else {
        el.chatMessages.scrollTop = el.chatMessages.scrollHeight;
      }
    });
  } else {
    el.chatMessages.scrollTop = prevScroll;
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
    items.length > 0 ? `${items.length} okunmuş / geçilmiş nabe` : 'Geçilen nabeler burada saklanır';

  const hasMoreMonths = store.loadedHistoryMonths < store.historyIndex.length;
  el.btnLoadMoreHistory.classList.toggle('hidden', !hasMoreMonths);

  if (items.length === 0) {
    el.historyList.innerHTML = `
      <div class="empty-state">
        <h3>Geçmiş boş</h3>
        <p>Beğenmeyip geçtiğiniz nabeler asla kaybolmaz; burada saklanır ve dilerseniz sonradan kurtarabilirsiniz.</p>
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
            <span class="history-date">${esc(formatDateTime(item.dismissedAt))}</span>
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
        <h3>Henüz üretim isteği yok</h3>
        <p>Bir ayet, hadis, söz veya konu ekleyip kuyruğa gönderdiğinizde /zamanli-nabe çalıştığında nabeler otomatik üretilir.</p>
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
            <span class="status-pill ${isPending ? 'pending' : 'done'}">${isPending ? 'Antigravity Bekliyor' : `Üretildi (${req.generatedCount || req.count})`}</span>
            <span class="history-date">${esc(formatRelTime(req.createdAt))}</span>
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
// Sheets (All Support Smooth Swipe-Down-To-Close)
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
    const starred = await store.toggleStar(catId, msgId);
    closeSheet();
    showToast(starred ? 'Yıldızlandı' : 'Yıldız kaldırıldı');
  });

  document.getElementById('act-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(msg.text);
      closeSheet();
      showToast('Kopyalandı');
    } catch {
      closeSheet();
      showToast('Kopyalama desteklenmiyor');
    }
  });

  document.getElementById('act-move').addEventListener('click', () => {
    openCategoryPickerSheet({
      title: 'Başka Kategoriye Taşı',
      excludeCatId: catId,
      onSelect: async ({ targetCatId, newCategoryName }) => {
        const res = await store.moveMessage(catId, msgId, { targetCatId, newCategoryName });
        closeSheet();
        if (res?.fromRemoved) closeCategoryChat({ fromPopState: true });
        showToast(`Taşındı: ${res?.destCat?.name || ''}`);
      }
    });
  });

  document.getElementById('act-remove').addEventListener('click', async () => {
    closeSheet();
    const res = await store.passMessage(catId, msgId, 'removed_from_liked');
    if (res?.categoryRemoved) closeCategoryChat({ fromPopState: true });
    showToast('Geçmişe gönderildi', res?.undo || null);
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
      showToast('Kategori adı güncellendi');
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });
}

function openExportOrDownload(catId) {
  const cat = store.getCategory(catId);
  if (!cat || (cat.likedCount || 0) === 0) {
    showToast('İndirilecek beğenilen nabe yok');
    return;
  }

  if ((cat.starredCount || 0) === 0) {
    store.exportCategoryTxt(catId, { starredOnly: false }).then((n) => {
      if (n > 0) showToast(`${n} nabe .txt olarak indirildi`);
    });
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
    const n = await store.exportCategoryTxt(catId, { starredOnly: false });
    closeSheet();
    showToast(`${n} nabe .txt olarak indirildi`);
  });

  document.getElementById('exp-star').addEventListener('click', async () => {
    const n = await store.exportCategoryTxt(catId, { starredOnly: true });
    closeSheet();
    showToast(`${n} yıldızlı nabe .txt olarak indirildi`);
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
    showToast('Sohbet güncellendi');
  });
}

function openNewRequestSheet() {
  let count = store.queue.defaultCount || DEFAULT_COUNT;
  const promptVal = store.queue.defaultPrompt || DEFAULT_PROMPT;

  openSheet(`
    <h3 class="sheet-title">Yeni Nabe İsteği</h3>
    <p class="sheet-subtitle">İsteğiniz kuyruğa eklenir; /zamanli-nabe çalıştığında nabeler otomatik üretilir.</p>
    <form id="req-form" class="form-stack">
      <label class="field-label">
        <span>Girdi (Ayet, hadis, söz veya konu)</span>
        <textarea id="req-seed" class="text-area" placeholder="Örn: Sabır, musibetin ilk anında gösterilendir…" required></textarea>
      </label>

      <div class="field-label">
        <span>Üretilecek Adet</span>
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
        <span>Üretim Prompt'u (İsterseniz değiştirebilirsiniz)</span>
        <textarea id="req-prompt" class="text-area sm">${esc(promptVal)}</textarea>
      </label>

      <div class="form-error hidden" id="req-error"></div>
      <div class="btn-row">
        <button type="button" class="secondary-btn" id="btn-req-cancel">Vazgeç</button>
        <button type="submit" class="primary-btn">Kuyruğa Gönder</button>
      </div>
    </form>
  `);

  const cntEl = document.getElementById('cnt-val');
  const syncCountUI = () => {
    cntEl.textContent = String(count);
    document.querySelectorAll('[data-qcnt]').forEach((b) => {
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
  document.querySelectorAll('[data-qcnt]').forEach((b) => {
    b.addEventListener('click', () => {
      count = Number(b.dataset.qcnt);
      syncCountUI();
    });
  });

  document.getElementById('btn-req-cancel').addEventListener('click', closeSheet);
  document.getElementById('req-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const seed = document.getElementById('req-seed').value;
    const prompt = document.getElementById('req-prompt').value;
    const errEl = document.getElementById('req-error');
    try {
      await store.addQueueRequest({ seed, count, prompt });
      closeSheet();
      showToast('İstek kuyruğa gönderildi');
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });
}

function openSettingsSheet() {
  const buildSettingsHtml = () => `
    <h3 class="sheet-title">Ayarlar</h3>

    <div class="settings-group" style="padding-top:2px;">
      <span class="settings-label">Görünüm</span>
      <div class="segmented">
        ${THEMES.map(
          (t) => `<button type="button" class="seg-btn ${store.theme === t.id ? 'active' : ''}" data-set-theme="${t.id}">${esc(t.name)}</button>`
        ).join('')}
      </div>
    </div>

    <div class="settings-group">
      <span class="settings-label">Yazı Boyutu</span>
      <div class="segmented three">
        ${FONT_SIZES.map(
          (s) => `<button type="button" class="seg-btn ${store.fontSize === s.id ? 'active' : ''}" data-set-size="${s.id}">${esc(s.label)}</button>`
        ).join('')}
      </div>
    </div>

    <div class="settings-group">
      <span class="settings-label">Yazı Tipi</span>
      <div class="font-list">
        ${FONTS.map(
          (f) => `
          <button type="button" class="font-row ${store.font === f.id ? 'active' : ''}" data-set-font="${f.id}">
            <span class="font-sample" style="font-family:${f.family};font-weight:${f.weight};">${esc(f.name)}</span>
            <span class="font-meta-tag">${esc(f.tag)}</span>
          </button>
        `
        ).join('')}
      </div>
    </div>

    <div class="settings-group">
      <span class="settings-label">Varsayılan Üretim Ayarları</span>
      <label class="field-label">
        <span>Varsayılan Prompt</span>
        <textarea id="set-def-prompt" class="text-area sm">${esc(store.queue.defaultPrompt || DEFAULT_PROMPT)}</textarea>
      </label>
      <label class="field-label">
        <span>Varsayılan Adet</span>
        <input type="number" id="set-def-count" class="text-input" min="1" max="100" value="${Number(store.queue.defaultCount || DEFAULT_COUNT)}">
      </label>
      <button type="button" id="btn-save-defaults" class="secondary-btn full">Varsayılanları Kaydet</button>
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

  const bindSettingsEvents = () => {
    const refreshInPlace = () => {
      const sc = el.sheetContent.scrollTop;
      const flSc = el.sheetContent.querySelector('.font-list')?.scrollTop || 0;
      el.sheetContent.innerHTML = buildSettingsHtml();
      bindSettingsEvents();
      el.sheetContent.scrollTop = sc;
      const fl = el.sheetContent.querySelector('.font-list');
      if (fl) fl.scrollTop = flSc;
    };

    el.sheetContent.querySelectorAll('[data-set-theme]').forEach((b) => {
      b.addEventListener('click', () => {
        store.setTheme(b.dataset.setTheme);
        refreshInPlace();
      });
    });

    el.sheetContent.querySelectorAll('[data-set-size]').forEach((b) => {
      b.addEventListener('click', () => {
        store.setFontSize(b.dataset.setSize);
        refreshInPlace();
      });
    });

    el.sheetContent.querySelectorAll('[data-set-font]').forEach((b) => {
      b.addEventListener('click', () => {
        store.setFont(b.dataset.setFont);
        refreshInPlace();
      });
    });

    document.getElementById('btn-save-defaults').addEventListener('click', async () => {
      const p = document.getElementById('set-def-prompt').value;
      const c = document.getElementById('set-def-count').value;
      await store.updateQueueDefaults({ defaultPrompt: p, defaultCount: c });
      closeSheet();
      showToast('Varsayılanlar güncellendi');
    });

    document.getElementById('btn-set-sync').addEventListener('click', async () => {
      closeSheet();
      await store.refreshFromRemote();
      showToast('Veriler güncellendi');
    });

    document.getElementById('btn-set-backup').addEventListener('click', async () => {
      closeSheet();
      await store.exportFullBackupJson();
      showToast('Tam yedek indirildi');
    });

    document.getElementById('btn-change-token').addEventListener('click', () => {
      closeSheet();
      store.disconnectToken();
    });
  };

  openSheet(buildSettingsHtml());
  bindSettingsEvents();
}

// ============================================================================
// Event Wiring
// ============================================================================

el.wpTabs.forEach((btn) => {
  btn.addEventListener('click', async () => {
    const tab = btn.dataset.tab;
    if (tab === activeTab) return;
    activeTab = tab;

    const idx = TAB_ORDER.indexOf(tab);
    el.wpTabIndicator.style.transform = `translate3d(${idx * 100}%, 0, 0)`;

    el.wpTabs.forEach((n) => n.classList.toggle('active', n.dataset.tab === tab));
    el.tabChats.classList.toggle('active', tab === 'chats');
    el.tabHistory.classList.toggle('active', tab === 'history');
    el.tabRequests.classList.toggle('active', tab === 'requests');
    el.fabNewRequest.classList.toggle('hidden', tab !== 'chats');

    if (tab === 'history' && store.loadedHistoryMonths === 0 && store.historyIndex.length > 0) {
      await store.loadHistoryNextMonth();
    }
    renderAll();
  });
});

el.chatFilters.addEventListener('click', (e) => {
  const chip = e.target.closest('.filter-chip');
  if (!chip) return;
  activeFilter = chip.dataset.filter;
  el.chatFilters.querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
  renderChatList();
});

el.btnOpenSearch.addEventListener('click', () => {
  searchOpen = true;
  el.headerBrand.classList.add('hidden');
  el.headerActions.classList.add('hidden');
  el.searchBarWrap.classList.remove('hidden');
  el.searchInput.focus();
});

el.btnCloseSearch.addEventListener('click', () => {
  searchOpen = false;
  searchQuery = '';
  el.searchInput.value = '';
  el.btnClearSearch.classList.add('hidden');
  el.searchBarWrap.classList.add('hidden');
  el.headerBrand.classList.remove('hidden');
  el.headerActions.classList.remove('hidden');
  renderAll();
});

el.btnClearSearch.addEventListener('click', () => {
  searchQuery = '';
  el.searchInput.value = '';
  el.btnClearSearch.classList.add('hidden');
  el.searchInput.focus();
  renderAll();
});

el.searchInput.addEventListener('input', () => {
  searchQuery = el.searchInput.value;
  el.btnClearSearch.classList.toggle('hidden', !searchQuery);
  renderAll();
});

el.btnSync.addEventListener('click', async () => {
  if (store.isDemo) {
    showToast('Önizleme modundasınız');
    return;
  }
  await store.refreshFromRemote();
  if (selectedCatId) await store.loadChat(selectedCatId, { forceRemote: true });
  renderAll();
});

el.btnOpenSettings.addEventListener('click', openSettingsSheet);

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

// Inline Left-Cross & Right-Thumbs-Up Controls with Smooth Fluid Motion
el.chatMessages.addEventListener('click', async (e) => {
  const likeBtn = e.target.closest('[data-action="like"]');
  if (likeBtn && selectedCatId) {
    if (likeBtn.dataset.busy) return;
    likeBtn.dataset.busy = '1';
    const catId = selectedCatId;
    const msgId = likeBtn.dataset.msgId;
    likeBtn.classList.add('popping');
    setTimeout(async () => {
      justPromotedMsgId = msgId;
      const res = await store.likeMessage(catId, msgId);
      if (res?.promotedCandidate) {
        showToast('Yeni kategori oluşturuldu ve nabe eklendi');
      }
    }, 240);
    return;
  }

  const passBtn = e.target.closest('[data-action="pass"]');
  if (passBtn && selectedCatId) {
    if (passBtn.dataset.busy) return;
    passBtn.dataset.busy = '1';
    const catId = selectedCatId;
    const msgId = passBtn.dataset.msgId;
    const wrap = passBtn.closest('.msg-wrap');
    if (wrap) wrap.classList.add('exiting-pass');
    setTimeout(async () => {
      const res = await store.passMessage(catId, msgId, 'passed');
      if (res?.categoryRemoved) {
        closeCategoryChat({ fromPopState: true });
        showToast('Geçmişe taşındı — aday kategori oluşturulmadı', res.undo);
      } else {
        showToast('Geçmişe taşındı', res?.undo || null);
      }
    }, 300);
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
  }, 440);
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
      const cat = await store.rescueFromHistory(month, itemId, { useOriginal: true });
      closeSheet();
      showToast(`Kurtarıldı: ${cat?.name || ''}`);
    },
    onSelect: async ({ targetCatId, newCategoryName }) => {
      const cat = await store.rescueFromHistory(month, itemId, { targetCatId, newCategoryName });
      closeSheet();
      showToast(`Kurtarıldı: ${cat?.name || ''}`);
    }
  });
});

el.fabNewRequest.addEventListener('click', openNewRequestSheet);
el.btnNewRequestInline.addEventListener('click', openNewRequestSheet);

el.requestList.addEventListener('click', async (e) => {
  const del = e.target.closest('[data-delete-req]');
  if (!del) return;
  await store.deleteQueueRequest(del.dataset.deleteReq);
  showToast('İstek kuyruktan kaldırıldı');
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
    showToast('GitHub bağlantısı kuruldu');
  } catch (err) {
    el.setupError.textContent = err.message || 'Bağlantı kurulamadı.';
    el.setupError.classList.remove('hidden');
  } finally {
    el.btnSetupConnect.disabled = false;
    el.btnSetupConnect.textContent = 'Bağlan ve Başlat';
  }
});

window.addEventListener('popstate', () => {
  if (!el.sheetBackdrop.classList.contains('hidden')) {
    closeSheet();
    return;
  }
  if (selectedCatId) {
    closeCategoryChat({ fromPopState: true });
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!el.sheetBackdrop.classList.contains('hidden')) closeSheet();
    else if (searchOpen) el.btnCloseSearch.click();
  }
});

// ============================================================================
// Bootstrap & Service Worker
// ============================================================================

store.subscribe(renderAll);
store.init();

if ('serviceWorker' in navigator && !store.isDemo) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
