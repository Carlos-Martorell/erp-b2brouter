// ─────────────────────────────────────────────────────────────
//  app.js  —  se carga el ÚLTIMO
//  Contiene todo el código del index.html que necesita
//  que config.js, api.js y los módulos ya estén cargados.
// ─────────────────────────────────────────────────────────────

// ── Navegación entre vistas ───────────────────────────────────
function showView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('view-' + name)?.classList.add('active');
  document.getElementById('nav-' + name)?.classList.add('active');
}

// ── Panel Request / Response ──────────────────────────────────
function addRRBlock(method, path, requestBody, responseBody, status) {
  const container = document.getElementById('rr-body');
  const block = document.createElement('div');
  block.className = 'rr-block open';

  const statusClass = status >= 200 && status < 300 ? 's-ok' : 's-err';
  const ts = new Date().toLocaleTimeString('es');
  const shortPath = path.replace(/\/\d{5,}/g, '/{id}');

  block.innerHTML = `
    <div class="rr-block-header" onclick="this.parentElement.classList.toggle('open')">
      <span class="method-pill method-${method}">${method}</span>
      <span class="rr-path">${shortPath}</span>
      <span class="status-pill ${statusClass}">${status}</span>
      <span class="rr-ts">${ts}</span>
    </div>
    <div class="rr-sections">
      <div class="rr-section">
        <div class="rr-section-label">REQUEST enviado</div>
        <div class="rr-json">${syntaxHL(requestBody)}</div>
      </div>
      <div class="rr-section">
        <div class="rr-section-label">RESPONSE recibida</div>
        <div class="rr-json">${syntaxHL(responseBody)}</div>
      </div>
    </div>
  `;

  container.prepend(block);
  setTimeout(() => block.classList.remove('open'), 5000);
}

function clearRR() {
  document.getElementById('rr-body').innerHTML =
    '<div style="color:var(--text3);font-size:11px;font-family:var(--mono);padding:8px;">Panel limpio.</div>';
}

// ── Syntax highlight básico ───────────────────────────────────
function syntaxHL(obj) {
  const json = typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2);
  return json
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"([^"]+)":/g, '<span style="color:#93c5fd">"$1"</span>:')
    .replace(/: "([^"]*)"/g, ': <span style="color:#86efac">"$1"</span>')
    .replace(/: (\d+\.?\d*)/g, ': <span style="color:#fcd34d">$1</span>')
    .replace(/: (true|false)/g, ': <span style="color:#a78bfa">$1</span>')
    .replace(/: null/g, ': <span style="color:#555e72">null</span>');
}

// ── Toast ─────────────────────────────────────────────────────
function toast(msg, type = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast' + (type !== 'ok' ? ' ' + type : '');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// ── Actualizar sidebar ────────────────────────────────────────
function updateSidebar() {
  document.getElementById('st-account').textContent  = APP.accountId ?? '—';
  document.getElementById('st-contacts').textContent = APP.contacts.length;
  document.getElementById('st-invoices').textContent = APP.invoices.length;
}

// ── Inicialización al cargar la página ───────────────────────
window.addEventListener('DOMContentLoaded', () => {
  const err = isReady();
  const statusEl = document.getElementById('api-status');

  if (err) {
    statusEl.textContent = '⚠ ' + err;
    statusEl.style.color = 'var(--amber)';
  } else {
    statusEl.textContent = 'API KEY: ••••' + APP.apiKey.slice(-6) + '  |  account: ' + APP.accountId;
    statusEl.style.color = 'var(--text3)';
  }

  updateSidebar();

  // Fechas por defecto
  const today = new Date().toISOString().slice(0,10);
  const in30  = new Date(Date.now()+30*86400e3).toISOString().slice(0,10);
  const dateEl = document.getElementById('inv-date');
  const dueEl  = document.getElementById('inv-due-date');
  if (dateEl) dateEl.value = today;
  if (dueEl)  dueEl.value  = in30;
});

// ── Cargar JSON de ejemplo en el textarea de facturas ────────
function loadExampleInvoice() {
  const contactId = APP.contacts[0]?.id ?? 'PON_AQUI_EL_CONTACT_ID';
  const today = new Date().toISOString().slice(0,10);
  const in30  = new Date(Date.now()+30*86400e3).toISOString().slice(0,10);

  const example = {
    send_after_import: true,
    invoice: {
      type:       "IssuedInvoice",
      contact_id: contactId,
      number:     "FA-2026-0001",
      date:       today,
      due_date:   in30,
      currency:   "EUR",
      payment_method: 4,
      remittance_information: "FA-2026-0001 — Tu empresa SAS, RCS Paris 123456789",
      payment_method_text:    "Virement bancaire, IBAN FR00 0000 0000 0000 0000 0000 000, BIC XXXXFRPP",
      payment_terms:          "Net 30 jours. Pénalité de retard : 12% annuel.",
      invoice_lines_attributes: [
        {
          quantity:    1,
          description: "Consulting services",
          price:       100.0,
          unit:        9,
          taxes_attributes: [
            { name: "TVA", percent: 20.0, category: "S" }
          ]
        }
      ]
    }
  };

  document.getElementById('inv-json').value = JSON.stringify(example, null, 2);
  toast('Ejemplo cargado — revisa el contact_id');
}