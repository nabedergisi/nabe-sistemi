/**
 * Nabe Sistemi — Local-first Store & Conflict-Safe GitHub Sync Engine
 */

import { idbGet, idbSet, idbDelete } from './db.js';
import { GitHubClient, DEFAULT_OWNER, DEFAULT_REPO } from './github.js';
import { createDemoSnapshot } from './demo.js?v=14';

const TOKEN_KEY = 'nabe_gh_token_v1';
const CALM_HUES = [152, 168, 185, 205, 32, 22, 44, 138, 195, 14, 120, 175];

export const DEFAULT_PROMPT =
  'Her biri yalnızca iki üç dizeden oluşan, kendi başına duran kısa ve sarsıcı şiirler yaz. Psikolojik çözümlemeler, felsefi açıklamalar veya süslü edebiyat cümleleri kurma; bunun yerine tek bir çarpıcı imgeyle insanın durumunu, dünyayla ya da birbiriyle olan gerilimini çıplak ve doğrudan söyle. Şiirsel olmayan sıradan veya sert kelimeleri bile gerektiğinde kullanmaktan çekinme; ama bunu yapay bir tuhaflık için değil, o anki hissi en keskin ve gizemli şekilde yakalamak için yap. Sözü uzatıp her şeyi açık etme; anlamın asıl ağırlığı söylenmeyen boşlukta kalsın.';
export const DEFAULT_COUNT = 20;

export function trNorm(str) {
  return String(str || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function pickHue(name) {
  const s = trNorm(name);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return CALM_HUES[Math.abs(h) % CALM_HUES.length];
}

export function makeId(prefix) {
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  const rand = Math.random().toString(16).slice(2, 8);
  return `${prefix}_${stamp}_${rand}`;
}

export function previewText(text, limit = 96) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  return flat.length <= limit ? flat : flat.slice(0, limit - 1).trimEnd() + '…';
}

export function slugifyFilename(name) {
  const map = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', İ: 'i', I: 'i', Ö: 'o', Ş: 's', Ü: 'u' };
  const ascii = String(name || 'nabe-kategorisi')
    .replace(/[çğıöşüÇĞİIÖŞÜ]/g, (c) => map[c] || c)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return (ascii || 'nabe-kategorisi') + '.txt';
}

export function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export class NabeStore {
  constructor() {
    const qs = new URLSearchParams(window.location.search);
    this.isDemo = qs.get('demo') === '1' || qs.has('onizleme');
    this.token = localStorage.getItem(TOKEN_KEY) || '';
    this.gh = new GitHubClient({ token: this.token, owner: DEFAULT_OWNER, repo: DEFAULT_REPO });

    this.categories = [];
    this.chats = new Map();
    this.historyIndex = [];
    this.historyMonths = new Map();
    this.loadedHistoryMonths = 0;

    this.inputsIndex = [];
    this.inputsMonths = new Map();
    this.loadedInputMonths = 0;

    this.queue = {
      version: 1,
      defaultPrompt: DEFAULT_PROMPT,
      defaultCount: DEFAULT_COUNT,
      items: []
    };

    this.pendingOps = [];
    this.syncing = false;
    this.syncState = 'idle';
    this.syncError = '';

    this.listeners = new Set();
    this.flushTimer = null;

    window.addEventListener('online', () => {
      if (this.pendingOps.length > 0) this.flushSync();
      else this.emit();
    });
    window.addEventListener('offline', () => {
      this.syncState = 'offline';
      this.emit();
    });
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    for (const fn of this.listeners) fn();
  }

  needsSetup() {
    return !this.isDemo && !this.token;
  }

  syncNativeCredentials() {
    if (this.isDemo) return;
    try {
      if (this.token) {
        window.NabeAndroid?.setCredentials?.(this.token, DEFAULT_OWNER, DEFAULT_REPO);
      } else {
        window.NabeAndroid?.clearCredentials?.();
      }
    } catch {
      // Ignore bridge errors outside Android wrapper
    }
  }

  async connectToken(token) {
    const clean = (token || '').trim();
    const testClient = new GitHubClient({ token: clean, owner: DEFAULT_OWNER, repo: DEFAULT_REPO });
    await testClient.verifyConnection();
    this.token = clean;
    this.gh.setToken(clean);
    localStorage.setItem(TOKEN_KEY, clean);
    this.syncNativeCredentials();
    await this.refreshFromRemote();
    this.emit();
  }

  disconnectToken() {
    this.token = '';
    this.gh.setToken('');
    localStorage.removeItem(TOKEN_KEY);
    this.syncNativeCredentials();
    this.emit();
  }

  async init() {

    if (this.isDemo) {
      const snap = createDemoSnapshot();
      this.categories = snap.categories.categories;
      for (const [cid, chat] of Object.entries(snap.chats)) {
        this.chats.set(cid, chat);
      }
      this.historyIndex = snap.historyIndex.months;
      for (const [m, data] of Object.entries(snap.historyMonths)) {
        this.historyMonths.set(m, data);
      }
      this.loadedHistoryMonths = this.historyIndex.length;

      this.inputsIndex = snap.inputsIndex?.months || [];
      for (const [m, data] of Object.entries(snap.inputsMonths || {})) {
        this.inputsMonths.set(m, data);
      }
      this.loadedInputMonths = this.inputsIndex.length;

      this.queue = snap.queue;
      this.syncState = 'idle';
      this.emit();
      return;
    }

    // Load cached local state immediately for instant startup
    const cachedCats = await idbGet('categories', null);
    if (cachedCats && Array.isArray(cachedCats.categories)) {
      this.categories = cachedCats.categories;
    }
    const cachedQueue = await idbGet('queue', null);
    if (cachedQueue) this.queue = cachedQueue;

    const cachedHistIdx = await idbGet('history_index', null);
    if (cachedHistIdx && Array.isArray(cachedHistIdx.months)) {
      this.historyIndex = cachedHistIdx.months;
    }

    const cachedInputsIdx = await idbGet('inputs_index', null);
    if (cachedInputsIdx && Array.isArray(cachedInputsIdx.months)) {
      this.inputsIndex = cachedInputsIdx.months;
    }

    const savedOps = await idbGet('pending_ops', []);
    if (Array.isArray(savedOps)) this.pendingOps = savedOps;

    this.emit();

    if (this.token) {
      this.syncNativeCredentials();
      if (this.pendingOps.length > 0 && navigator.onLine) {
        await this.flushSync();
      }
      await this.refreshFromRemote();
    }
  }

  async refreshFromRemote() {
    if (this.isDemo || !this.token) return;
    if (!navigator.onLine) {
      this.syncState = 'offline';
      this.emit();
      return;
    }
    if (this.pendingOps.length > 0) {
      await this.flushSync();
    }

    this.syncState = 'syncing';
    this.syncError = '';
    this.emit();

    try {
      const [catsRes, queueRes, histIdxRes, inputsIdxRes] = await Promise.all([
        this.gh.getJson('data/categories.json', { version: 1, categories: [] }),
        this.gh.getJson('data/queue.json', {
          version: 1,
          defaultPrompt: DEFAULT_PROMPT,
          defaultCount: DEFAULT_COUNT,
          items: []
        }),
        this.gh.getJson('data/history/index.json', { months: [] }),
        this.gh.getJson('data/inputs/index.json', { months: [] })
      ]);

      this.categories = Array.isArray(catsRes.data?.categories) ? catsRes.data.categories : [];
      this.queue = {
        version: 1,
        defaultPrompt: queueRes.data?.defaultPrompt || DEFAULT_PROMPT,
        defaultCount: Number(queueRes.data?.defaultCount) || DEFAULT_COUNT,
        items: Array.isArray(queueRes.data?.items) ? queueRes.data.items : []
      };
      this.historyIndex = Array.isArray(histIdxRes.data?.months)
        ? [...histIdxRes.data.months].sort().reverse()
        : [];
      this.inputsIndex = Array.isArray(inputsIdxRes.data?.months)
        ? [...inputsIdxRes.data.months].sort().reverse()
        : [];

      await Promise.all([
        idbSet('categories', { version: 1, updatedAt: new Date().toISOString(), categories: this.categories }),
        idbSet('queue', this.queue),
        idbSet('history_index', { months: this.historyIndex }),
        idbSet('inputs_index', { months: this.inputsIndex })
      ]);

      // Refresh latest loaded inputs month if user has opened Girdiler tab
      if (this.loadedInputMonths > 0 && this.inputsIndex.length > 0) {
        const latestMonth = this.inputsIndex[0];
        try {
          const mRes = await this.gh.getJson(`data/inputs/${latestMonth}.json`, { month: latestMonth, items: [] });
          const payload = mRes.data || { month: latestMonth, items: [] };
          this.inputsMonths.set(latestMonth, payload);
          await idbSet(`inputs_${latestMonth}`, payload);
        } catch {
          // Keep cached month
        }
      }

      // Invalidate cached open chats on full refresh so newly arrived messages load cleanly
      this.syncState = this.pendingOps.length > 0 ? 'pending' : 'idle';
      this.emit();
    } catch (err) {
      this.syncState = 'error';
      this.syncError = err.message || 'Senkronizasyon hatası';
      this.emit();
    }
  }

  async loadChat(catId, { forceRemote = false } = {}) {
    if (this.isDemo) {
      return this.chats.get(catId) || { id: catId, name: this.getCategory(catId)?.name || '', messages: [] };
    }

    if (!forceRemote && this.chats.has(catId)) {
      // Refresh in background if online and no pending edits for this chat
      const hasPending = this.pendingOps.some((op) => op.catId === catId);
      if (navigator.onLine && this.token && !hasPending) {
        this.fetchRemoteChat(catId).catch(() => {});
      }
      return this.chats.get(catId);
    }

    const cached = await idbGet(`chat_${catId}`, null);
    if (cached && !forceRemote) {
      this.chats.set(catId, cached);
      this.emit();
    }

    const hasPending = this.pendingOps.some((op) => op.catId === catId);
    if (navigator.onLine && this.token && !hasPending) {
      const remote = await this.fetchRemoteChat(catId);
      if (remote) return remote;
    }

    if (this.chats.has(catId)) return this.chats.get(catId);
    const empty = { id: catId, name: this.getCategory(catId)?.name || '', messages: [] };
    this.chats.set(catId, empty);
    return empty;
  }

  async fetchRemoteChat(catId) {
    const res = await this.gh.getJson(`data/chats/${catId}.json`, null);
    if (res.exists && res.data) {
      this.chats.set(catId, res.data);
      await idbSet(`chat_${catId}`, res.data);
      this.recalcCategoryMeta(catId, res.data);
      this.emit();
      return res.data;
    }
    return null;
  }

  async loadHistoryNextMonth() {
    if (this.isDemo) return;
    if (this.loadedHistoryMonths >= this.historyIndex.length) return;
    const month = this.historyIndex[this.loadedHistoryMonths];
    this.loadedHistoryMonths++;

    const cached = await idbGet(`history_${month}`, null);
    if (cached) {
      this.historyMonths.set(month, cached);
      this.emit();
    }

    if (navigator.onLine && this.token) {
      try {
        const res = await this.gh.getJson(`data/history/${month}.json`, { month, items: [] });
        const payload = res.data || { month, items: [] };
        this.historyMonths.set(month, payload);
        await idbSet(`history_${month}`, payload);
        this.emit();
      } catch {
        // Keep cached
      }
    }
  }

  getAllLoadedHistoryItems() {
    const out = [];
    for (const m of this.historyIndex) {
      const bucket = this.historyMonths.get(m);
      if (bucket && Array.isArray(bucket.items)) {
        for (const item of bucket.items) {
          out.push({ ...item, _month: m });
        }
      }
    }
    out.sort((a, b) => String(b.dismissedAt || '').localeCompare(String(a.dismissedAt || '')));
    return out;
  }

  async loadInputsNextMonth() {
    if (this.isDemo) return;
    if (this.loadedInputMonths >= this.inputsIndex.length) return;
    const month = this.inputsIndex[this.loadedInputMonths];
    this.loadedInputMonths++;

    const cached = await idbGet(`inputs_${month}`, null);
    if (cached) {
      this.inputsMonths.set(month, cached);
      this.emit();
    }

    if (navigator.onLine && this.token) {
      try {
        const res = await this.gh.getJson(`data/inputs/${month}.json`, { month, items: [] });
        const payload = res.data || { month, items: [] };
        this.inputsMonths.set(month, payload);
        await idbSet(`inputs_${month}`, payload);
        this.emit();
      } catch {
        // Keep cached
      }
    }
  }

  getAllLoadedInputs() {
    const out = [];
    const seenIds = new Set();
    const seenSeeds = new Set();

    for (const m of this.inputsIndex) {
      const bucket = this.inputsMonths.get(m);
      if (bucket && Array.isArray(bucket.items)) {
        for (const item of bucket.items) {
          if (!item || !item.seed) continue;
          if (item.id && seenIds.has(item.id)) continue;
          if (item.id) seenIds.add(item.id);
          seenSeeds.add(trNorm(item.seed));
          out.push({ ...item, _month: m });
        }
      }
    }

    // Also include completed queue requests that predate data/inputs/ archiving
    for (const q of this.queue.items || []) {
      if (q.status !== 'done' || !q.seed) continue;
      const norm = trNorm(q.seed);
      if (seenSeeds.has(norm)) continue;
      seenSeeds.add(norm);
      out.push({
        id: `q_${q.id}`,
        batchId: null,
        title: null,
        seed: q.seed,
        generatedCount: q.generatedCount || q.count || null,
        categories: [],
        sourceKind: 'queue',
        createdAt: q.processedAt || q.createdAt || ''
      });
    }

    out.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    return out;
  }

  getCategory(catId) {
    return this.categories.find((c) => c.id === catId) || null;
  }

  getSortedCategories() {
    return [...this.categories].sort((a, b) => {
      // Categories with unread messages rise to the top (WhatsApp feel)
      const au = (a.unreadCount || 0) > 0 ? 1 : 0;
      const bu = (b.unreadCount || 0) > 0 ? 1 : 0;
      if (au !== bu) return bu - au;
      return String(b.lastMessageAt || b.createdAt || '').localeCompare(
        String(a.lastMessageAt || a.createdAt || '')
      );
    });
  }

  getTotalUnreadCount() {
    return this.categories.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  }

  getPendingQueueCount() {
    return (this.queue.items || []).filter((q) => q.status === 'pending').length;
  }

  recalcCategoryMeta(catId, chat) {
    const cat = this.getCategory(catId);
    if (!cat || !chat) return null;
    const msgs = chat.messages || [];
    const liked = msgs.filter((m) => m.status === 'liked');
    const unread = msgs.filter((m) => m.status === 'unread');
    const starred = liked.filter((m) => m.starred);

    cat.likedCount = liked.length;
    cat.unreadCount = unread.length;
    cat.starredCount = starred.length;

    if (liked.length > 0) {
      cat.status = 'active';
    } else if (unread.length > 0) {
      cat.status = 'candidate';
    }

    const lastMsg = msgs[msgs.length - 1];
    if (lastMsg) {
      cat.lastPreview = previewText(lastMsg.text);
      cat.lastMessageAt = lastMsg.createdAt || cat.lastMessageAt;
    }

    // Enforce core invariant: empty category (0 liked & 0 unread) is removed so AI never sees dead/unapproved categories
    if (liked.length === 0 && unread.length === 0) {
      this.categories = this.categories.filter((c) => c.id !== catId);
      this.chats.delete(catId);
      return { removed: true };
    }
    return { removed: false, cat };
  }

  async persistLocalCategoryAndChat(catId, { deleted = false } = {}) {
    if (this.isDemo) return;
    await idbSet('categories', {
      version: 1,
      updatedAt: new Date().toISOString(),
      categories: this.categories
    });
    if (deleted) {
      await idbDelete(`chat_${catId}`);
    } else if (this.chats.has(catId)) {
      await idbSet(`chat_${catId}`, this.chats.get(catId));
    }
  }

  async enqueueSyncOp(op) {
    if (this.isDemo) return;
    this.pendingOps.push({ ...op, ts: Date.now() });
    await idbSet('pending_ops', this.pendingOps);
    this.syncState = navigator.onLine ? 'pending' : 'offline';
    this.emit();

    clearTimeout(this.flushTimer);
    this.flushTimer = setTimeout(() => this.flushSync(), 500);
  }

  // =========================================================================
  // Core User Actions
  // =========================================================================

  async likeMessage(catId, msgId) {
    const chat = this.chats.get(catId);
    const cat = this.getCategory(catId);
    if (!chat || !cat) return null;

    const msg = chat.messages.find((m) => m.id === msgId);
    if (!msg) return null;

    const wasCandidate = cat.status === 'candidate';
    msg.status = 'liked';
    msg.reviewedAt = new Date().toISOString();

    this.recalcCategoryMeta(catId, chat);
    await this.persistLocalCategoryAndChat(catId);
    this.emit();

    await this.enqueueSyncOp({
      type: 'chat_update',
      catId,
      chat: structuredClone(chat),
      cat: structuredClone(this.getCategory(catId)),
      deletedMsgIds: [],
      commitMsg: `beğen: ${cat.name.slice(0, 48)}`
    });

    return { promotedCandidate: wasCandidate };
  }

  async passMessage(catId, msgId, reason = 'passed') {
    const chat = this.chats.get(catId);
    const cat = this.getCategory(catId);
    if (!chat || !cat) return null;

    const idx = chat.messages.findIndex((m) => m.id === msgId);
    if (idx === -1) return null;

    const [removedMsg] = chat.messages.splice(idx, 1);
    const catSnapshot = structuredClone(cat);
    const month = currentMonthKey();
    const now = new Date().toISOString();

    const historyItem = {
      id: removedMsg.id,
      text: removedMsg.text,
      originalCategoryId: cat.id,
      originalCategoryName: cat.name,
      dismissedAt: now,
      createdAt: removedMsg.createdAt || now,
      reason
    };

    // Add to local history
    if (!this.historyIndex.includes(month)) {
      this.historyIndex.unshift(month);
      this.loadedHistoryMonths = Math.max(this.loadedHistoryMonths, 1);
    }
    const bucket = this.historyMonths.get(month) || { month, items: [] };
    bucket.items.unshift(historyItem);
    this.historyMonths.set(month, bucket);

    const { removed: categoryRemoved } = this.recalcCategoryMeta(catId, chat);

    if (!this.isDemo) {
      await Promise.all([
        this.persistLocalCategoryAndChat(catId, { deleted: categoryRemoved }),
        idbSet('history_index', { months: this.historyIndex }),
        idbSet(`history_${month}`, bucket)
      ]);
    }
    this.emit();

    await this.enqueueSyncOp({
      type: 'pass_message',
      catId,
      categoryRemoved,
      chat: categoryRemoved ? null : structuredClone(chat),
      cat: categoryRemoved ? null : structuredClone(this.getCategory(catId)),
      deletedMsgIds: [removedMsg.id],
      month,
      historyItem,
      commitMsg: reason === 'passed' ? 'geç: nabe geçmişe taşındı' : 'kaldır: beğenilen nabe geçmişe taşındı'
    });

    return {
      categoryRemoved,
      undo: async () => {
        await this.undoPass({ catSnapshot, removedMsg, insertIdx: idx, month, historyItemId: historyItem.id });
      }
    };
  }

  async undoPass({ catSnapshot, removedMsg, insertIdx, month, historyItemId }) {
    // Restore category if it had been deleted
    let cat = this.getCategory(catSnapshot.id);
    if (!cat) {
      cat = structuredClone(catSnapshot);
      this.categories.push(cat);
    }
    let chat = this.chats.get(cat.id);
    if (!chat) {
      chat = { id: cat.id, name: cat.name, messages: [] };
      this.chats.set(cat.id, chat);
    }

    const pos = Math.min(insertIdx, chat.messages.length);
    chat.messages.splice(pos, 0, removedMsg);
    this.recalcCategoryMeta(cat.id, chat);

    // Remove from history bucket
    const bucket = this.historyMonths.get(month);
    if (bucket) {
      bucket.items = bucket.items.filter((x) => x.id !== historyItemId);
      if (!this.isDemo) await idbSet(`history_${month}`, bucket);
    }

    await this.persistLocalCategoryAndChat(cat.id);
    this.emit();

    await this.enqueueSyncOp({
      type: 'undo_pass',
      catId: cat.id,
      chat: structuredClone(chat),
      cat: structuredClone(cat),
      month,
      removedHistoryId: historyItemId,
      commitMsg: 'geri al: nabe sohbete geri yüklendi'
    });
  }

  async toggleStar(catId, msgId) {
    const chat = this.chats.get(catId);
    const cat = this.getCategory(catId);
    if (!chat || !cat) return false;
    const msg = chat.messages.find((m) => m.id === msgId);
    if (!msg) return false;

    msg.starred = !msg.starred;
    this.recalcCategoryMeta(catId, chat);
    await this.persistLocalCategoryAndChat(catId);
    this.emit();

    await this.enqueueSyncOp({
      type: 'chat_update',
      catId,
      chat: structuredClone(chat),
      cat: structuredClone(cat),
      deletedMsgIds: [],
      commitMsg: msg.starred ? 'yıldızla: nabe işaretlendi' : 'yıldız kaldır'
    });

    return msg.starred;
  }

  async renameCategory(catId, rawNewName) {
    const newName = String(rawNewName || '').replace(/\s+/g, ' ').trim();
    if (!newName) throw new Error('Kategori adı boş olamaz.');
    const cat = this.getCategory(catId);
    if (!cat) return;

    const dup = this.categories.find((c) => c.id !== catId && trNorm(c.name) === trNorm(newName));
    if (dup) throw new Error('Bu isimde başka bir kategori zaten var.');

    cat.name = newName;
    cat.avatarHue = pickHue(newName);
    const chat = await this.loadChat(catId);
    chat.name = newName;

    await this.persistLocalCategoryAndChat(catId);
    this.emit();

    await this.enqueueSyncOp({
      type: 'chat_update',
      catId,
      chat: structuredClone(chat),
      cat: structuredClone(cat),
      deletedMsgIds: [],
      commitMsg: `kategori yeniden adlandırıldı: ${newName.slice(0, 48)}`
    });
  }

  async moveMessage(fromCatId, msgId, { targetCatId = null, newCategoryName = null }) {
    const fromChat = await this.loadChat(fromCatId);
    const fromCat = this.getCategory(fromCatId);
    if (!fromChat || !fromCat) return null;

    const idx = fromChat.messages.findIndex((m) => m.id === msgId);
    if (idx === -1) return null;

    let destCat = null;
    if (targetCatId) {
      destCat = this.getCategory(targetCatId);
    } else if (newCategoryName) {
      const clean = String(newCategoryName).replace(/\s+/g, ' ').trim();
      if (!clean) throw new Error('Yeni kategori adı boş olamaz.');
      const existing = this.categories.find((c) => trNorm(c.name) === trNorm(clean));
      if (existing) {
        destCat = existing;
      } else {
        const now = new Date().toISOString();
        destCat = {
          id: makeId('cat'),
          name: clean,
          status: 'active',
          likedCount: 0,
          unreadCount: 0,
          starredCount: 0,
          lastPreview: '',
          lastMessageAt: now,
          createdAt: now,
          avatarHue: pickHue(clean)
        };
        this.categories.push(destCat);
        this.chats.set(destCat.id, { id: destCat.id, name: destCat.name, messages: [] });
      }
    }

    if (!destCat || destCat.id === fromCatId) return null;

    const destChat = await this.loadChat(destCat.id);
    const [msg] = fromChat.messages.splice(idx, 1);
    msg.status = 'liked';
    msg.reviewedAt = msg.reviewedAt || new Date().toISOString();
    destChat.messages.push(msg);

    const { removed: fromRemoved } = this.recalcCategoryMeta(fromCatId, fromChat);
    this.recalcCategoryMeta(destCat.id, destChat);

    await Promise.all([
      this.persistLocalCategoryAndChat(fromCatId, { deleted: fromRemoved }),
      this.persistLocalCategoryAndChat(destCat.id)
    ]);
    this.emit();

    await this.enqueueSyncOp({
      type: 'move_message',
      fromCatId,
      fromRemoved,
      fromChat: fromRemoved ? null : structuredClone(fromChat),
      fromCat: fromRemoved ? null : structuredClone(this.getCategory(fromCatId)),
      deletedFromMsgIds: [msg.id],
      toCatId: destCat.id,
      toChat: structuredClone(destChat),
      toCat: structuredClone(destCat),
      commitMsg: `taşı: nabe -> ${destCat.name.slice(0, 44)}`
    });

    return { fromRemoved, destCat };
  }

  async rescueFromHistory(month, itemId, { targetCatId = null, newCategoryName = null, useOriginal = false }) {
    const bucket = this.historyMonths.get(month);
    if (!bucket) return null;
    const idx = bucket.items.findIndex((i) => i.id === itemId);
    if (idx === -1) return null;

    const [histItem] = bucket.items.splice(idx, 1);
    const now = new Date().toISOString();

    let destCat = null;
    if (useOriginal) {
      destCat =
        this.getCategory(histItem.originalCategoryId) ||
        this.categories.find((c) => trNorm(c.name) === trNorm(histItem.originalCategoryName));
      if (!destCat) {
        const name = histItem.originalCategoryName || 'Kurtarılan Kategori';
        destCat = {
          id: histItem.originalCategoryId || makeId('cat'),
          name,
          status: 'active',
          likedCount: 0,
          unreadCount: 0,
          starredCount: 0,
          lastPreview: '',
          lastMessageAt: now,
          createdAt: now,
          avatarHue: pickHue(name)
        };
        this.categories.push(destCat);
        this.chats.set(destCat.id, { id: destCat.id, name: destCat.name, messages: [] });
      }
    } else if (targetCatId) {
      destCat = this.getCategory(targetCatId);
    } else if (newCategoryName) {
      const clean = String(newCategoryName).replace(/\s+/g, ' ').trim();
      if (!clean) throw new Error('Kategori adı boş olamaz.');
      destCat = this.categories.find((c) => trNorm(c.name) === trNorm(clean));
      if (!destCat) {
        destCat = {
          id: makeId('cat'),
          name: clean,
          status: 'active',
          likedCount: 0,
          unreadCount: 0,
          starredCount: 0,
          lastPreview: '',
          lastMessageAt: now,
          createdAt: now,
          avatarHue: pickHue(clean)
        };
        this.categories.push(destCat);
        this.chats.set(destCat.id, { id: destCat.id, name: destCat.name, messages: [] });
      }
    }

    if (!destCat) {
      bucket.items.splice(idx, 0, histItem);
      return null;
    }

    const destChat = await this.loadChat(destCat.id);
    destChat.messages.push({
      id: histItem.id,
      text: histItem.text,
      status: 'liked',
      starred: false,
      createdAt: histItem.createdAt || now,
      reviewedAt: now,
      batchId: 'rescued'
    });

    this.recalcCategoryMeta(destCat.id, destChat);
    if (!this.isDemo) {
      await Promise.all([
        this.persistLocalCategoryAndChat(destCat.id),
        idbSet(`history_${month}`, bucket)
      ]);
    }
    this.emit();

    await this.enqueueSyncOp({
      type: 'undo_pass',
      catId: destCat.id,
      chat: structuredClone(destChat),
      cat: structuredClone(destCat),
      month,
      removedHistoryId: histItem.id,
      commitMsg: `kurtar: geçmişten -> ${destCat.name.slice(0, 44)}`
    });

    return destCat;
  }

  // =========================================================================
  // Manual Antigravity Queue Actions
  // =========================================================================

  async addQueueRequest({ seed, count, prompt }) {
    const cleanSeed = String(seed || '').trim();
    if (!cleanSeed) throw new Error('Lütfen bir ayet, hadis, söz veya konu yazın.');

    const item = {
      id: makeId('req'),
      seed: cleanSeed,
      count: Math.max(1, Math.min(100, Number(count) || this.queue.defaultCount || DEFAULT_COUNT)),
      prompt: String(prompt || '').trim() || this.queue.defaultPrompt || DEFAULT_PROMPT,
      status: 'pending',
      createdAt: new Date().toISOString(),
      processedAt: null,
      generatedCount: null
    };

    this.queue.items.unshift(item);
    if (!this.isDemo) await idbSet('queue', this.queue);
    this.emit();

    await this.enqueueSyncOp({
      type: 'queue_add',
      item,
      commitMsg: `istek: yeni nabe üretim görevi (${item.count} adet)`
    });

    return item;
  }

  async deleteQueueRequest(reqId) {
    this.queue.items = this.queue.items.filter((q) => q.id !== reqId);
    if (!this.isDemo) await idbSet('queue', this.queue);
    this.emit();

    await this.enqueueSyncOp({
      type: 'queue_delete',
      reqId,
      commitMsg: 'istek: kuyruktan silindi'
    });
  }

  async updateQueueDefaults({ defaultPrompt, defaultCount }) {
    this.queue.defaultPrompt = String(defaultPrompt || '').trim() || DEFAULT_PROMPT;
    this.queue.defaultCount = Math.max(1, Math.min(100, Number(defaultCount) || DEFAULT_COUNT));
    if (!this.isDemo) await idbSet('queue', this.queue);
    this.emit();

    await this.enqueueSyncOp({
      type: 'queue_defaults',
      defaultPrompt: this.queue.defaultPrompt,
      defaultCount: this.queue.defaultCount,
      commitMsg: 'ayarlar: varsayılan prompt/adet güncellendi'
    });
  }

  // =========================================================================
  // Export (.txt numbered & full JSON backup)
  // =========================================================================

  async exportCategoryTxt(catId, { starredOnly = false } = {}) {
    const cat = this.getCategory(catId);
    const chat = await this.loadChat(catId);
    if (!cat || !chat) return 0;

    let liked = (chat.messages || []).filter((m) => m.status === 'liked');
    if (starredOnly) liked = liked.filter((m) => m.starred);
    if (liked.length === 0) return 0;

    const content =
      liked
        .map((m, i) => `${i + 1}. ${String(m.text || '').trim()}`)
        .join('\n\n') + '\n';

    const suffix = starredOnly ? '-yildizli' : '';
    const filename = slugifyFilename(cat.name).replace(/\.txt$/, `${suffix}.txt`);
    this.triggerDownload(content, filename, 'text/plain;charset=utf-8');
    return liked.length;
  }

  async exportFullBackupJson() {
    const chatsObj = {};
    for (const cat of this.categories) {
      const chat = await this.loadChat(cat.id);
      chatsObj[cat.id] = chat;
    }
    const backup = {
      exportedAt: new Date().toISOString(),
      categories: this.categories,
      chats: chatsObj,
      queue: this.queue
    };
    const stamp = new Date().toISOString().slice(0, 10);
    this.triggerDownload(
      JSON.stringify(backup, null, 2),
      `nabe-sistemi-yedek-${stamp}.json`,
      'application/json;charset=utf-8'
    );
  }

  triggerDownload(content, filename, mime) {
    if (typeof window.NabeAndroid?.saveTextFile === 'function') {
      try {
        window.NabeAndroid.saveTextFile(filename, content, mime);
        return;
      } catch {
        // Fallback to browser blob download
      }
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);
  }

  // =========================================================================
  // Serialized Conflict-Safe GitHub Sync Worker
  // =========================================================================

  async flushSync() {
    if (this.isDemo || !this.token || this.syncing || this.pendingOps.length === 0) return;
    if (!navigator.onLine) {
      this.syncState = 'offline';
      this.emit();
      return;
    }

    this.syncing = true;
    this.syncState = 'syncing';
    this.syncError = '';
    this.emit();

    try {
      while (this.pendingOps.length > 0 && navigator.onLine) {
        const op = this.pendingOps[0];
        await this.executeSyncOp(op);
        this.pendingOps.shift();
        await idbSet('pending_ops', this.pendingOps);
      }
      this.syncState = this.pendingOps.length > 0 ? 'pending' : 'idle';
    } catch (err) {
      this.syncState = 'error';
      this.syncError = err.message || 'Senkronizasyon hatası';
    } finally {
      this.syncing = false;
      this.emit();
    }
  }

  mergeChatData(remoteChat, localChat, deletedIds = []) {
    const delSet = new Set(deletedIds || []);
    if (!localChat) {
      if (!remoteChat) return null;
      const kept = (remoteChat.messages || []).filter((m) => !delSet.has(m.id));
      return kept.length > 0 ? { ...remoteChat, messages: kept } : null;
    }

    const localMap = new Map((localChat.messages || []).map((m) => [m.id, m]));
    const merged = [...(localChat.messages || [])];

    // Preserve any newly arrived remote messages Antigravity pushed concurrently
    if (remoteChat && Array.isArray(remoteChat.messages)) {
      for (const rm of remoteChat.messages) {
        if (!localMap.has(rm.id) && !delSet.has(rm.id)) {
          merged.push(rm);
        }
      }
    }

    if (merged.length === 0) return null;
    return {
      id: localChat.id,
      name: localChat.name,
      messages: merged
    };
  }

  mergeCategoryIndex(remoteCatsDoc, updates = [], removedIds = []) {
    const now = new Date().toISOString();
    const list = Array.isArray(remoteCatsDoc?.categories) ? [...remoteCatsDoc.categories] : [];
    const removeSet = new Set(removedIds || []);
    const filtered = list.filter((c) => !removeSet.has(c.id));

    for (const u of updates) {
      if (!u) continue;
      const idx = filtered.findIndex((c) => c.id === u.id);
      if (idx >= 0) filtered[idx] = { ...filtered[idx], ...u };
      else filtered.push(u);
    }

    return { version: 1, updatedAt: now, categories: filtered };
  }

  async executeSyncOp(op) {
    if (op.type === 'chat_update') {
      const chatRes = await this.gh.mutateJson(
        `data/chats/${op.catId}.json`,
        (remote) => this.mergeChatData(remote, op.chat, op.deletedMsgIds),
        op.commitMsg
      );
      const finalCat = this.recomputeCatFromRemoteChat(op.cat, chatRes.data);
      await this.gh.mutateJson(
        'data/categories.json',
        (remote) => this.mergeCategoryIndex(remote, finalCat ? [finalCat] : [], finalCat ? [] : [op.catId]),
        op.commitMsg
      );
      return;
    }

    if (op.type === 'pass_message') {
      // 1. Append to monthly history
      await this.gh.mutateJson(
        `data/history/${op.month}.json`,
        (remote) => {
          const items = Array.isArray(remote?.items) ? [...remote.items] : [];
          if (!items.some((x) => x.id === op.historyItem.id)) {
            items.unshift(op.historyItem);
          }
          return { month: op.month, items };
        },
        op.commitMsg
      );
      // 2. Ensure month listed in history index
      await this.gh.mutateJson(
        'data/history/index.json',
        (remote) => {
          const months = Array.isArray(remote?.months) ? [...remote.months] : [];
          if (!months.includes(op.month)) months.push(op.month);
          months.sort().reverse();
          return { months };
        },
        op.commitMsg
      );
      // 3. Update or delete chat
      const chatRes = await this.gh.mutateJson(
        `data/chats/${op.catId}.json`,
        (remote) => this.mergeChatData(remote, op.chat, op.deletedMsgIds),
        op.commitMsg
      );
      const finalCat = chatRes.deleted ? null : this.recomputeCatFromRemoteChat(op.cat, chatRes.data);
      // 4. Update or remove category from index
      await this.gh.mutateJson(
        'data/categories.json',
        (remote) => this.mergeCategoryIndex(remote, finalCat ? [finalCat] : [], finalCat ? [] : [op.catId]),
        op.commitMsg
      );
      return;
    }

    if (op.type === 'undo_pass') {
      await this.gh.mutateJson(
        `data/history/${op.month}.json`,
        (remote) => {
          const items = (remote?.items || []).filter((x) => x.id !== op.removedHistoryId);
          return { month: op.month, items };
        },
        op.commitMsg
      );
      const chatRes = await this.gh.mutateJson(
        `data/chats/${op.catId}.json`,
        (remote) => this.mergeChatData(remote, op.chat, []),
        op.commitMsg
      );
      const finalCat = this.recomputeCatFromRemoteChat(op.cat, chatRes.data);
      await this.gh.mutateJson(
        'data/categories.json',
        (remote) => this.mergeCategoryIndex(remote, finalCat ? [finalCat] : [], []),
        op.commitMsg
      );
      return;
    }

    if (op.type === 'move_message') {
      const toRes = await this.gh.mutateJson(
        `data/chats/${op.toCatId}.json`,
        (remote) => this.mergeChatData(remote, op.toChat, []),
        op.commitMsg
      );
      const fromRes = await this.gh.mutateJson(
        `data/chats/${op.fromCatId}.json`,
        (remote) => this.mergeChatData(remote, op.fromChat, op.deletedFromMsgIds),
        op.commitMsg
      );
      const finalTo = this.recomputeCatFromRemoteChat(op.toCat, toRes.data);
      const finalFrom = fromRes.deleted ? null : this.recomputeCatFromRemoteChat(op.fromCat, fromRes.data);
      const updates = [finalTo, finalFrom].filter(Boolean);
      const removed = finalFrom ? [] : [op.fromCatId];
      await this.gh.mutateJson(
        'data/categories.json',
        (remote) => this.mergeCategoryIndex(remote, updates, removed),
        op.commitMsg
      );
      return;
    }

    if (op.type === 'queue_add') {
      await this.gh.mutateJson(
        'data/queue.json',
        (remote) => {
          const base = remote || {
            version: 1,
            defaultPrompt: DEFAULT_PROMPT,
            defaultCount: DEFAULT_COUNT,
            items: []
          };
          const items = Array.isArray(base.items) ? [...base.items] : [];
          if (!items.some((x) => x.id === op.item.id)) items.unshift(op.item);
          return { ...base, items };
        },
        op.commitMsg
      );
      return;
    }

    if (op.type === 'queue_delete') {
      await this.gh.mutateJson(
        'data/queue.json',
        (remote) => {
          const base = remote || { version: 1, defaultPrompt: DEFAULT_PROMPT, defaultCount: DEFAULT_COUNT, items: [] };
          return { ...base, items: (base.items || []).filter((x) => x.id !== op.reqId) };
        },
        op.commitMsg
      );
      return;
    }

    if (op.type === 'queue_defaults') {
      await this.gh.mutateJson(
        'data/queue.json',
        (remote) => {
          const base = remote || { version: 1, items: [] };
          return { ...base, defaultPrompt: op.defaultPrompt, defaultCount: op.defaultCount };
        },
        op.commitMsg
      );
    }
  }

  recomputeCatFromRemoteChat(baseCat, mergedChat) {
    if (!mergedChat || !Array.isArray(mergedChat.messages) || mergedChat.messages.length === 0) return null;
    const msgs = mergedChat.messages;
    const liked = msgs.filter((m) => m.status === 'liked');
    const unread = msgs.filter((m) => m.status === 'unread');
    const starred = liked.filter((m) => m.starred);
    const last = msgs[msgs.length - 1];
    return {
      ...(baseCat || {
        id: mergedChat.id,
        name: mergedChat.name,
        createdAt: new Date().toISOString(),
        avatarHue: pickHue(mergedChat.name)
      }),
      name: mergedChat.name,
      status: liked.length > 0 ? 'active' : 'candidate',
      likedCount: liked.length,
      unreadCount: unread.length,
      starredCount: starred.length,
      lastPreview: last ? previewText(last.text) : '',
      lastMessageAt: last?.createdAt || baseCat?.lastMessageAt || new Date().toISOString()
    };
  }
}
