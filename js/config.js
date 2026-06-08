


// ─────────────────────────────────────────────────────────────
//  config.js  —  EDITA ESTE ARCHIVO PRIMERO
//  Define el objeto APP global que todos los módulos comparten.
// ─────────────────────────────────────────────────────────────

const APP = {

  // ── Credenciales de staging ────────────────────────────────
  apiKey:     'stag_2acbcbf9f842a2e750396333efe4b4885346b299',   // Settings → API Keys
  apiVersion: '2026-04-20',
  baseUrl:    'https://api-staging.b2brouter.net',

  // ── Tu empresa (ya existe en staging) ─────────────────────
  // Encuéntralo en la URL: app-staging.b2brouter.net/accounts/XXXXX
  accountId:  272369,   // ejemplo: 83428

  // ── Datos que guardamos durante la sesión ─────────────────
  // Se rellenan solos cuando haces llamadas — no toques esto
  contacts:   [],    // { id, name, cin_value, country }
  invoices:   [],    // { id, number, state, tax_report_ids }
  taxReports: [],    // { id, state, ledger_id }

};

// Comprueba si estamos listos para llamar a la API.
// Devuelve null si todo ok, o un string con el error.
function isReady() {
  if (!APP.apiKey || APP.apiKey === 'PON_AQUI_TU_API_KEY') {
    return 'Falta la API key en config.js';
  }
  if (!APP.accountId) {
    return 'Falta el accountId en config.js';
  }
  return null;
}