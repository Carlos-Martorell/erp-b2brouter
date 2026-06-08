// ui.js — Todo lo que afecta al DOM: log panel, toasts, renderizado de resultados.
// Los archivos de lógica (accounts.js, invoices.js...) llaman a estas funciones
// para mostrar resultados sin mezclar lógica con presentación.

const ui = {

  // ─── Log panel (columna derecha) ───────────────────────────────────────────

  log(method, path, data, status) {
    const body = typeof data === 'object' ? JSON.stringify(data, null, 2) : String(data);
    this._addLogEntry(method, path, body, status);
  },

  logError(method, path, message) {
    this._addLogEntry(method, path, message, 0);
  },

  _addLogEntry(method, path, body, status) {
    const container = document.getElementById('log-body');
    if (!container) return;

    const entry = document.createElement('div');
    entry.className = 'log-entry';

    const isOk = status >= 200 && status < 300;
    const statusClass = status === 0 ? 'status-err' : isOk ? 'status-2xx' : 'status-4xx';
    const statusText = status === 0 ? 'ERR' : status;
    const shortPath = path.replace(/\/\d{4,}/g, '/{id}');
    const ts = new Date().toLocaleTimeString('es');

    entry.innerHTML = `
      <div class="log-entry-header" onclick="this.parentElement.classList.toggle('expanded')">
        <span class="log-method log-${method}">${method}</span>
        <span class="log-url">${shortPath}</span>
        <span class="log-status ${statusClass}">${statusText}</span>
        <span class="log-ts">${ts}</span>
      </div>
      <pre class="log-body-content">${this._escapeHtml(body)}</pre>
    `;

    container.prepend(entry);

    // Expandir automáticamente la última entrada 3 segundos
    entry.classList.add('expanded');
    setTimeout(() => entry.classList.remove('expanded'), 3000);
  },

  clearLog() {
    const container = document.getElementById('log-body');
    if (container) container.innerHTML = '';
  },

  // ─── Toasts (notificaciones flotantes) ─────────────────────────────────────

  toast(message, type = 'ok') {
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.textContent = message;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3500);
  },

  // ─── Renderizado de resultados ─────────────────────────────────────────────

  // Muestra un resultado en un card de la sección principal
  // Uso: ui.showResult('account-result', data.account)
  showResult(cardId, data) {
    const card = document.getElementById(cardId);
    if (!card) return;
    card.classList.remove('hidden');
    const content = card.querySelector('.result-content');
    if (content) content.innerHTML = this._renderKV(data);
  },

  hideResult(cardId) {
    const card = document.getElementById(cardId);
    if (card) card.classList.add('hidden');
  },

  // Renderiza un objeto como tabla clave-valor
  _renderKV(obj, prefix = '') {
    if (typeof obj !== 'object' || obj === null) {
      return `<span class="kv-value">${obj}</span>`;
    }
    return Object.entries(obj).map(([k, v]) => {
      const key = prefix ? `${prefix}.${k}` : k;
      if (typeof v === 'object' && v !== null) {
        return this._renderKV(v, key);
      }
      return `
        <div class="kv-row">
          <span class="kv-key">${key}</span>
          <span class="kv-value">${v !== null ? v : 'null'}</span>
        </div>
      `;
    }).join('');
  },

  // ─── Sidebar: estado global ────────────────────────────────────────────────

  updateSidebar(state) {
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    set('sidebar-account', state.accountId ?? '—');
    set('sidebar-contacts', state.contacts?.length ?? 0);
    set('sidebar-invoices', state.invoices?.length ?? 0);

    const dgfipEl = document.getElementById('sidebar-dgfip');
    if (dgfipEl) {
      dgfipEl.innerHTML = state.dgfipActive
        ? '<span class="ok">✅ activo</span>'
        : '<span class="err">❌ inactivo</span>';
    }
  },

  // ─── Navegación ────────────────────────────────────────────────────────────

  showView(name) {
    document.querySelectorAll('[data-view]').forEach(v => v.classList.add('hidden'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    const view = document.querySelector(`[data-view="${name}"]`);
    if (view) view.classList.remove('hidden');

    const nav = document.querySelector(`[data-nav="${name}"]`);
    if (nav) nav.classList.add('active');
  },

  setBadge(step, status) {
    const el = document.getElementById(`badge-${step}`);
    if (!el) return;
    el.className = 'step-badge';
    if (status === 'done')    { el.classList.add('step-done'); el.textContent = '✓'; }
    else if (status === 'active') { el.classList.add('step-active'); el.textContent = '→'; }
    else                      { el.textContent = ''; }
  },

  // ─── Helpers internos ──────────────────────────────────────────────────────

  _escapeHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  },
};
