// invoices.js — Paso 4: enviar factura pegando JSON directamente

async function sendInvoice() {
  const raw = document.getElementById('inv-json').value.trim();

  if (!raw) { toast('Pega un JSON primero', 'warn'); return; }

  // Parseamos para validar que es JSON correcto
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch (e) {
    toast('JSON inválido: ' + e.message, 'err');
    return;
  }

  const data = await apiFetch('POST', `/accounts/${APP.accountId}/invoices`, payload);

  if (data?.invoice) {
    APP.invoices.push(data.invoice);
    updateSidebar();
    toast(`✅ Factura enviada — ID: ${data.invoice.id} | estado: ${data.invoice.state}`);

    if (data.invoice.tax_report_ids?.length) {
      APP.taxReports.push({ id: data.invoice.tax_report_ids[0], invoiceId: data.invoice.id });
      toast(`📋 Tax report ID: ${data.invoice.tax_report_ids[0]}`);
    }

    // Mostrar errores si los hay (factura creada pero bloqueada)
    if (data.invoice.errors?.length) {
      toast('⚠ ' + data.invoice.errors.join(' · '), 'warn');
    }
  }
}