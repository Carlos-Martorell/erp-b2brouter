// lifecycle.js — Flux 6: ciclo de vida de facturas y tax reports.
// Corresponde a:
//   GET /invoices/{id}              ← estado de la factura
//   GET /tax_reports/{id}           ← estado del tax report (lo que va al PPF)
//   GET /accounts/{id}/tax_reports  ← listado para conciliación VAT
//
// ¿Qué es el Flux 6?
// Cada factura pasa por un ciclo de estados. Los estados vienen de los CDV
// (Comptes-Rendus de Validation) que la DGFiP envía de forma asíncrona.
// Un CDV puede llegar hasta 24h después de enviar la factura.
//
// Ciclo para facturas B2B domésticas (Flux 1):
//   sending → sent → registered → accepted / refused → allegedly_paid
//
// Ciclo del tax report (lo que B2Brouter envía al PPF):
//   new → sent → acknowledged → registered (terminal ✅) / refused / error (terminales ❌)
//
// Para Flux 10 (cross-border / B2C), los tax reports se agrupan en Ledgers
// diarios y siguen el mismo ciclo que arriba.

// ─── Ver estado de una factura concreta ──────────────────────────────────────
async function checkInvoiceState(invoiceId) {
  if (!invoiceId) {
    invoiceId = getVal('lc-invoice-id');
    if (!invoiceId) { ui.toast('Introduce un invoice ID', 'warn'); return; }
  }

  const data = await apiFetch('GET', `/invoices/${invoiceId}`);

  if (data?.invoice) {
    const inv = data.invoice;
    renderLifecycleCard(inv);

    // Si tiene tax_report_ids, también cargamos el estado del tax report
    if (inv.tax_report_ids?.length) {
      await checkTaxReportState(inv.tax_report_ids[0]);
    }
  }
}

// ─── Ver estado del tax report (lo que fue al PPF) ───────────────────────────
async function checkTaxReportState(taxReportId) {
  if (!taxReportId) {
    taxReportId = getVal('lc-tax-report-id');
    if (!taxReportId) { ui.toast('Introduce un tax report ID', 'warn'); return; }
  }

  const data = await apiFetch('GET', `/tax_reports/${taxReportId}`);

  if (data?.tax_report) {
    renderTaxReportCard(data.tax_report);
  }
}

// ─── Listar tax reports de la cuenta (para conciliación IVA) ─────────────────
async function listTaxReports() {
  const accountId = CONFIG.ACCOUNT_ID;
  if (!accountId) { ui.toast('Configura la cuenta primero', 'warn'); return; }

  const data = await apiFetch('GET', `/accounts/${accountId}/tax_reports?offset=0&limit=25`);

  if (data?.tax_reports) {
    renderTaxReportList(data.tax_reports);
  }
}

// ─── Marcar factura recibida como aceptada o rechazada ───────────────────────
// (solo para ReceivedInvoice — cuando actúas como comprador)
async function markInvoiceAs(invoiceId, newState) {
  // newState: 'accepted' (205 Approuvée) | 'refused' (210 Refusée)
  const data = await apiFetch('POST', `/invoices/${invoiceId}/mark_as`, { state: newState });
  if (data) ui.toast(`✅ Factura marcada como ${newState}`);
}

// ─── Renderizado del ciclo de vida ────────────────────────────────────────────
function renderLifecycleCard(inv) {
  const container = document.getElementById('lifecycle-result');
  if (!container) return;

  const STATES = ['sending', 'sent', 'registered', 'accepted', 'allegedly_paid'];
  const ERROR_STATES = ['refused', 'error'];
  const currentIdx = STATES.indexOf(inv.state);
  const isError = ERROR_STATES.includes(inv.state);

  const stepsHtml = STATES.map((s, i) => {
    let cls = 'lc-step';
    if (isError && s === 'registered') cls += ' lc-error';
    else if (i < currentIdx) cls += ' lc-done';
    else if (i === currentIdx) cls += ' lc-current';
    return `<span class="${cls}">${s}</span>`;
  }).join('<span class="lc-arrow">→</span>');

  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="card">
      <div class="card-title">Factura #${inv.id} — ${inv.number}</div>
      <div class="lifecycle-steps">${stepsHtml}</div>
      ${isError ? `<div class="info-box error" style="margin-top:10px;">
        Estado: <strong>${inv.state}</strong><br>
        ${inv.errors?.length ? inv.errors.join('<br>') : 'Sin detalle de error disponible.'}
        <br><br>Las facturas en error no se pueden retransmitir. Borra esta y crea una nueva con el error corregido.
      </div>` : ''}
      ${inv.state === 'sending' ? `<div class="info-box tip" style="margin-top:10px;">
        La factura está en cola. El PPF enviará un CDV confirmando recepción.
        Los CDV llegan de forma asíncrona — revisa de nuevo en 24-48h.
      </div>` : ''}
      <div style="margin-top:12px;">
        ${renderKVSmall({ id: inv.id, number: inv.number, state: inv.state,
          date: inv.date, total: inv.total, tax_report_ids: inv.tax_report_ids?.join(', ') })}
      </div>
    </div>
  `;
}

function renderTaxReportCard(tr) {
  const container = document.getElementById('tax-report-result');
  if (!container) return;

  // Estados del tax report (lo que va al PPF)
  const TR_STATES = ['new', 'sent', 'acknowledged', 'registered'];
  const idx = TR_STATES.indexOf(tr.state);

  const stepsHtml = TR_STATES.map((s, i) => {
    let cls = 'lc-step';
    if (tr.state === 'refused' || tr.state === 'error') {
      cls += i <= 1 ? ' lc-done' : ' lc-error';
    } else {
      if (i < idx) cls += ' lc-done';
      else if (i === idx) cls += ' lc-current';
    }
    return `<span class="${cls}">${s}</span>`;
  }).join('<span class="lc-arrow">→</span>');

  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="card">
      <div class="card-title">Tax Report #${tr.id} — ${tr.state === 'registered' ? '✅ aceptado por DGFiP' : tr.state}</div>
      <div class="lifecycle-steps">${stepsHtml}</div>
      ${tr.ledger_id ? `<div class="info-box tip" style="margin-top:8px;">
        Este tax report es <strong>Flux 10</strong> (cross-border / B2C).<br>
        Está agrupado en el Ledger #${tr.ledger_id}, que se envía al PPF una vez al día (02:00h servidor).
      </div>` : `<div class="info-box tip" style="margin-top:8px;">
        Este tax report es <strong>Flux 1</strong> (B2B doméstico).<br>
        Se transmitió individualmente al PPF (no en Ledger).
      </div>`}
      <div style="margin-top:12px;">
        ${renderKVSmall({ id: tr.id, state: tr.state, ledger_id: tr.ledger_id ?? 'Flux 1 (sin ledger)' })}
      </div>
    </div>
  `;
}

function renderTaxReportList(list) {
  const container = document.getElementById('tax-report-list');
  if (!container) return;

  const stateClass = { registered:'badge-green', refused:'badge-red', error:'badge-red',
    sent:'badge-blue', acknowledged:'badge-blue', new:'badge-gray' };

  container.innerHTML = list.map(tr => `
    <div class="inv-row">
      <span class="inv-num">#${tr.id}</span>
      <span class="inv-type">${tr.ledger_id ? 'Flux 10' : 'Flux 1'}</span>
      <span class="badge ${stateClass[tr.state] ?? 'badge-gray'}">${tr.state}</span>
      <button class="btn-ghost" onclick="checkTaxReportState(${tr.id})">ver detalle</button>
    </div>
  `).join('') || '<p class="empty-state">No hay tax reports.</p>';
}

// ─── Helper render ─────────────────────────────────────────────────────────────
function renderKVSmall(obj) {
  return Object.entries(obj).map(([k,v]) => `
    <div class="kv-row">
      <span class="kv-key">${k}</span>
      <span class="kv-value">${v ?? 'null'}</span>
    </div>
  `).join('');
}
