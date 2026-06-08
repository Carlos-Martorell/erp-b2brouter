// accounts.js — Paso 1: crear cuenta de empresa.
// Corresponde a: POST /accounts
// Documentación: https://developer.b2brouter.net/reference/create-account
//
// ¿Qué hace esto en la reforma francesa?
// Registra la empresa en B2Brouter. El account ID que devuelve se usa en
// TODAS las llamadas siguientes (contacts, invoices, tax_report_settings).

// Estado local de este módulo
const accountsState = {
  accountId: CONFIG.ACCOUNT_ID ?? null,
};

async function createAccount() {
  // Recogemos los valores del formulario HTML
  const payload = {
    account: {
      country:        getVal('acc-country'),
      name:           getVal('acc-name'),
      address:        getVal('acc-address'),
      city:           getVal('acc-city'),
      postalcode:     getVal('acc-zip'),
      email:          getVal('acc-email'),
      cin_scheme:     getVal('acc-cin-scheme'),   // '0009' = SIRET, '0002' = SIREN
      cin_value:      getVal('acc-cin'),           // el SIRET o SIREN
      rounding_method: 'half_up',
    },
  };

  // tin_value es opcional — si se omite, B2Brouter lo calcula del SIREN automáticamente
  const tin = getVal('acc-tin');
  if (tin) {
    payload.account.tin_value  = tin;
    payload.account.tin_scheme = 9957;  // código ISO 6523 para identificador fiscal francés
  }

  // Llamada a la API (centralizada en api.js)
  const data = await apiFetch('POST', '/accounts', payload);

  if (data?.account) {
    // Guardamos el ID para usarlo en los pasos siguientes
    accountsState.accountId = data.account.id;
    CONFIG.ACCOUNT_ID = data.account.id;  // lo compartimos con los demás módulos

    // Actualizar la UI
    ui.showResult('account-result', data.account);
    ui.setBadge('setup', 'done');
    ui.setBadge('dgfip', 'active');
    ui.updateSidebar({ accountId: accountsState.accountId, dgfipActive: false, contacts: [], invoices: [] });
    ui.toast('✅ Cuenta creada. Ahora activa DGFiP (paso 2).');
  }
}

// ─── Helper: leer valor de un input por ID ────────────────────────────────────
function getVal(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}
