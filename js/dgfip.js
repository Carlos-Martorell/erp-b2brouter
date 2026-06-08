// dgfip.js — Paso 2: activar DGFiP (Tax Report Settings).
// Corresponde a: POST /accounts/{id}/tax_report_settings
// Documentación: https://developer.b2brouter.net/reference/create-tax-report-setting
//
// ¿Qué activa esto en la reforma francesa?
//
// Flux 13 — Annuaire: publica tu SIREN/SIRET en el directorio central del PPF.
//   Sin esto, nadie puede enviarte facturas ni tú puedes emitirlas.
//   La propagación tarda hasta 24h (limitación de la DGFiP, no de B2Brouter).
//
// Peppol 0225: crea el transport Peppol para recibir facturas de cualquier
//   plataforma conectada a la red Peppol francesa.
//
// Nota sobre enterprise_size:
//   - ge / eti → obligación de emitir desde 1 sept 2026
//   - pme / micro → obligación de emitir desde 1 sept 2027
//   Si el partner es pme/micro y estamos antes de sept-2027, activa con
//   annuaire_only: true para registrarles en el Annuaire sin e-reporting todavía.

async function activateDgfip() {
  const accountId = CONFIG.ACCOUNT_ID;
  if (!accountId) {
    ui.toast('Crea la cuenta primero (paso 1)', 'warn');
    return;
  }

  const payload = {
    tax_report_setting: {
      code:            'dgfip',                        // siempre 'dgfip' para Francia
      start_date:      getVal('dgfip-start'),           // cuándo empieza el e-reporting
      type_operation:  getVal('dgfip-type-op'),         // 'services' | 'goods' | 'mixed'
      naf_code:        getVal('dgfip-naf'),             // código NAF/APE de la empresa
      enterprise_size: getVal('dgfip-size'),            // 'micro' | 'pme' | 'eti' | 'ge'
      email:           getVal('dgfip-email'),           // para notificaciones fiscales
      enabled:         true,
    },
  };

  // annuaire_only: true → solo registra en el directorio, sin generar e-reporting todavía.
  // Útil para PME/micro que en 2026 solo tienen obligación de RECIBIR, no de emitir.
  const annuaireOnly = document.getElementById('dgfip-annuaire-only')?.checked;
  if (annuaireOnly) {
    payload.tax_report_setting.annuaire_only = true;
  }

  const data = await apiFetch('POST', `/accounts/${accountId}/tax_report_settings`, payload);

  if (data?.tax_report_setting) {
    ui.showResult('dgfip-result', data.tax_report_setting);
    ui.setBadge('dgfip', 'done');
    ui.setBadge('contact', 'active');
    ui.toast('✅ DGFiP activado. Recuerda: el Annuaire tarda hasta 24h en propagar.');
  }
}
