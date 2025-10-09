(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const STORAGE_KEY = 'healthCheckerStateV1';

  /** @type {{targets: Array<any>, settings: {intervalMs:number, timeoutMs:number, running:boolean}}} */
  const state = {
    targets: [],
    settings: { intervalMs: 15000, timeoutMs: 5000, running: false },
  };

  let intervalHandle = null;

  function genId() {
    return 't_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function sampleTargets() {
    return [
      { id: genId(), name: 'HTTP 200', url: 'https://httpstat.us/200', method: 'HEAD', active: true },
      { id: genId(), name: 'HTTP 503', url: 'https://httpstat.us/503', method: 'HEAD', active: true },
      { id: genId(), name: 'GitHub API', url: 'https://api.github.com/', method: 'GET', active: true },
    ];
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.targets)) {
          state.targets = parsed.targets;
        }
        if (parsed && parsed.settings) {
          state.settings = { ...state.settings, ...parsed.settings };
        }
      }
    } catch (err) {
      console.warn('Failed to load state:', err);
    }
    if (!state.targets || state.targets.length === 0) {
      state.targets = sampleTargets();
      saveState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Failed to save state:', err);
    }
  }

  function isValidUrl(url) {
    try {
      const u = new URL(url);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (s) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[s]);
  }
  const escapeAttr = escapeHtml;

  function timeAgo(ts) {
    const now = Date.now();
    const diff = Math.max(0, now - ts);
    const sec = Math.floor(diff / 1000);
    if (sec < 60) return sec + 's ago';
    const min = Math.floor(sec / 60);
    if (min < 60) return min + 'm ago';
    const hr = Math.floor(min / 60);
    if (hr < 24) return hr + 'h ago';
    const d = Math.floor(hr / 24);
    return d + 'd ago';
  }

  function computeStatusDisplay(t) {
    if (!t.lastCheckedAt) return { label: 'UNKNOWN', className: 'badge-neutral', title: 'Not checked yet' };
    if (t.lastOk) return { label: 'UP', className: 'badge-success', title: `OK in ${t.lastDurationMs} ms` };
    return { label: 'DOWN', className: 'badge-danger', title: t.errorMessage ? t.errorMessage : 'Request failed' };
  }

  function render() {
    $('interval-seconds').value = Math.round(state.settings.intervalMs / 1000);
    $('timeout-seconds').value = Math.round(state.settings.timeoutMs / 1000);
    $('start-stop-btn').textContent = state.settings.running ? 'Pause' : 'Start';

    const tbody = document.querySelector('#targets-table tbody');
    tbody.innerHTML = '';
    for (const t of state.targets) {
      const tr = document.createElement('tr');
      tr.dataset.id = t.id;
      const statusInfo = computeStatusDisplay(t);
      tr.innerHTML = `
        <td class="name">${escapeHtml(t.name || '')}</td>
        <td class="url"><a href="${escapeAttr(t.url)}" target="_blank" rel="noopener">${escapeHtml(t.url)}</a></td>
        <td class="status"><span class="badge ${statusInfo.className}" title="${escapeAttr(statusInfo.title)}">${statusInfo.label}</span></td>
        <td class="latency">${t.lastDurationMs != null ? t.lastDurationMs + ' ms' : '—'}</td>
        <td class="code">${t.lastStatusCode != null ? t.lastStatusCode : '—'}</td>
        <td class="checked">${t.lastCheckedAt ? timeAgo(t.lastCheckedAt) : '—'}</td>
        <td class="actions">
          <button class="btn small check-one">Check</button>
          <button class="btn small toggle-active">${t.active ? 'Disable' : 'Enable'}</button>
          <button class="btn small danger remove">Remove</button>
        </td>
      `;
      tbody.appendChild(tr);
    }
  }

  function setRowBusy(tr, isBusy) {
    const btn = tr.querySelector('button.check-one');
    if (!btn) return;
    btn.disabled = isBusy;
    btn.textContent = isBusy ? '...' : 'Check';
  }

  function setGlobalBusy(isBusy) {
    const btn = $('check-all-btn');
    btn.disabled = isBusy;
    btn.textContent = isBusy ? 'Checking...' : 'Check Now';
  }

  async function checkTarget(target) {
    const controller = new AbortController();
    const timerId = setTimeout(() => controller.abort('timeout'), state.settings.timeoutMs);
    const started = performance.now();
    let statusCode = null;
    try {
      const resp = await fetch(target.url, {
        method: target.method || 'GET',
        signal: controller.signal,
        cache: 'no-store',
      });
      statusCode = resp.status;
      const ok = resp.ok;
      const durationMs = Math.round(performance.now() - started);
      Object.assign(target, {
        lastOk: ok,
        lastStatusCode: statusCode,
        lastDurationMs: durationMs,
        lastCheckedAt: Date.now(),
        errorMessage: '',
      });
    } catch (err) {
      const durationMs = Math.round(performance.now() - started);
      const reason = err && err.name === 'AbortError'
        ? `Timed out after ${state.settings.timeoutMs} ms`
        : (err && err.message ? err.message : 'Network error');
      Object.assign(target, {
        lastOk: false,
        lastStatusCode: statusCode,
        lastDurationMs: durationMs,
        lastCheckedAt: Date.now(),
        errorMessage: reason,
      });
    } finally {
      clearTimeout(timerId);
    }
  }

  async function checkAll() {
    const activeTargets = state.targets.filter((t) => t.active);
    if (activeTargets.length === 0) return;
    setGlobalBusy(true);
    await Promise.allSettled(activeTargets.map((t) => checkTarget(t)));
    saveState();
    render();
    setGlobalBusy(false);
  }

  function start() {
    if (intervalHandle) clearInterval(intervalHandle);
    state.settings.running = true;
    intervalHandle = setInterval(checkAll, state.settings.intervalMs);
    saveState();
    render();
  }

  function stop() {
    state.settings.running = false;
    if (intervalHandle) {
      clearInterval(intervalHandle);
      intervalHandle = null;
    }
    saveState();
    render();
  }

  function attachHandlers() {
    $('add-target-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('target-name').value.trim();
      const url = $('target-url').value.trim();
      const method = $('target-method').value;
      if (!isValidUrl(url)) {
        alert('Please enter a valid http(s) URL.');
        return;
      }
      state.targets.push({ id: genId(), name, url, method, active: true, lastCheckedAt: null });
      $('target-name').value = '';
      $('target-url').value = '';
      saveState();
      render();
    });

    $('targets-table').addEventListener('click', (e) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      const tr = target.closest('tr');
      if (!tr) return;
      const id = tr.dataset.id;
      const item = state.targets.find((t) => t.id === id);
      if (!item) return;

      if (target.classList.contains('check-one')) {
        setRowBusy(tr, true);
        checkTarget(item)
          .then(() => { saveState(); render(); })
          .finally(() => setRowBusy(tr, false));
      } else if (target.classList.contains('remove')) {
        if (confirm('Remove this target?')) {
          state.targets = state.targets.filter((t) => t.id !== id);
          saveState();
          render();
        }
      } else if (target.classList.contains('toggle-active')) {
        item.active = !item.active;
        saveState();
        render();
      }
    });

    $('start-stop-btn').addEventListener('click', () => {
      if (state.settings.running) stop(); else start();
    });

    $('check-all-btn').addEventListener('click', () => {
      checkAll();
    });

    $('clear-results-btn').addEventListener('click', () => {
      for (const t of state.targets) {
        delete t.lastOk;
        delete t.lastStatusCode;
        delete t.lastDurationMs;
        delete t.lastCheckedAt;
        delete t.errorMessage;
      }
      saveState();
      render();
    });

    $('interval-seconds').addEventListener('change', () => {
      const seconds = Math.max(2, parseInt($('interval-seconds').value, 10) || 15);
      state.settings.intervalMs = seconds * 1000;
      if (state.settings.running) start();
      saveState();
      render();
    });

    $('timeout-seconds').addEventListener('change', () => {
      const seconds = Math.max(1, parseInt($('timeout-seconds').value, 10) || 5);
      state.settings.timeoutMs = seconds * 1000;
      saveState();
      render();
    });
  }

  function init() {
    loadState();
    attachHandlers();
    render();
    if (state.settings.running) {
      start();
      checkAll();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
