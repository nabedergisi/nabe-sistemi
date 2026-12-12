/**
 * GitHub Contents API client for nabedergisi/nabe-sistemi-data
 * Supports UTF-8 JSON read/write, file deletion, and conflict-safe merge retries.
 */

const API_BASE = 'https://api.github.com';
export const DEFAULT_OWNER = 'nabedergisi';
export const DEFAULT_REPO = 'nabe-sistemi-data';
export const DEFAULT_BRANCH = 'main';

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUtf8(b64) {
  const clean = (b64 || '').replace(/\n/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export class GitHubClient {
  constructor({ token, owner = DEFAULT_OWNER, repo = DEFAULT_REPO, branch = DEFAULT_BRANCH }) {
    this.token = (token || '').trim();
    this.owner = owner;
    this.repo = repo;
    this.branch = branch;
    this.shaCache = new Map();
  }

  setToken(token) {
    this.token = (token || '').trim();
  }

  hasToken() {
    return Boolean(this.token);
  }

  headers(extra = {}) {
    return {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${this.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...extra
    };
  }

  async verifyConnection() {
    const res = await fetch(`${API_BASE}/repos/${this.owner}/${this.repo}`, {
      headers: this.headers(),
      cache: 'no-store'
    });
    if (!res.ok) {
      if (res.status === 401) throw new Error('Token geçersiz veya süresi dolmuş.');
      if (res.status === 404) throw new Error('Depo bulunamadı veya bu tokenin erişim yetkisi yok.');
      throw new Error(`Bağlantı hatası (${res.status}).`);
    }
    const data = await res.json();
    if (data.permissions && data.permissions.push === false) {
      throw new Error('Bu token sadece okuma yetkisine sahip; Contents: Read and write yetkisi gerekli.');
    }
    return data;
  }

  async getJson(path, fallback = null) {
    const url = `${API_BASE}/repos/${this.owner}/${this.repo}/contents/${encodeURI(path)}?ref=${encodeURIComponent(this.branch)}&_t=${Date.now()}`;
    const res = await fetch(url, {
      headers: this.headers(),
      cache: 'no-store'
    });

    if (res.status === 404) {
      this.shaCache.delete(path);
      return { data: fallback, sha: null, exists: false };
    }
    if (!res.ok) {
      throw new Error(`GitHub okuma hatası (${res.status}): ${path}`);
    }

    const body = await res.json();
    this.shaCache.set(path, body.sha);

    let text = '';
    if (body.content) {
      text = base64ToUtf8(body.content);
    } else if (body.download_url) {
      // Fallback for files > 1MB
      const rawRes = await fetch(body.download_url, { cache: 'no-store' });
      text = await rawRes.text();
    }

    return {
      data: text ? JSON.parse(text) : fallback,
      sha: body.sha,
      exists: true
    };
  }

  /**
   * Conflict-safe JSON writer: fetches latest remote file, runs `mergeFn(remoteData)`
   * to produce the merged JSON, and retries cleanly on 409 SHA conflicts.
   */
  async mutateJson(path, mergeFn, commitMessage, maxRetries = 4) {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const current = await this.getJson(path, null);
      const nextData = mergeFn(current.data);

      // If mergeFn returns null, delete the file if it exists
      if (nextData === null) {
        if (current.exists && current.sha) {
          const delOk = await this.deleteFile(path, commitMessage, current.sha);
          if (delOk) return { deleted: true };
          continue;
        }
        return { deleted: true };
      }

      const content = utf8ToBase64(JSON.stringify(nextData, null, 2) + '\n');
      const payload = {
        message: commitMessage,
        content,
        branch: this.branch
      };
      if (current.sha) payload.sha = current.sha;

      const res = await fetch(`${API_BASE}/repos/${this.owner}/${this.repo}/contents/${encodeURI(path)}`, {
        method: 'PUT',
        headers: this.headers({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const saved = await res.json();
        if (saved.content?.sha) this.shaCache.set(path, saved.content.sha);
        return { data: nextData, sha: saved.content?.sha || null };
      }

      if (res.status === 409 || res.status === 422) {
        // Concurrent update happened — retry with fresh remote state
        await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        continue;
      }

      const errText = await res.text().catch(() => '');
      throw new Error(`GitHub yazma hatası (${res.status}): ${errText.slice(0, 140)}`);
    }
    throw new Error(`Senkronizasyon çakışması giderilemedi: ${path}`);
  }

  async deleteFile(path, commitMessage, knownSha = null) {
    let sha = knownSha || this.shaCache.get(path);
    if (!sha) {
      const cur = await this.getJson(path, null);
      if (!cur.exists) return true;
      sha = cur.sha;
    }

    const res = await fetch(`${API_BASE}/repos/${this.owner}/${this.repo}/contents/${encodeURI(path)}`, {
      method: 'DELETE',
      headers: this.headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        message: commitMessage,
        sha,
        branch: this.branch
      })
    });

    if (res.ok || res.status === 404) {
      this.shaCache.delete(path);
      return true;
    }
    if (res.status === 409) return false;
    throw new Error(`GitHub silme hatası (${res.status}): ${path}`);
  }
}
