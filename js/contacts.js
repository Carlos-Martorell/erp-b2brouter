// ─────────────────────────────────────────────────────────────
//  contacts.js
//  Paso 3: crear contacto + verificar Annuaire (Flux 14)
//
//  Depende de: config.js, api.js
// ─────────────────────────────────────────────────────────────

// ── Crear contacto ────────────────────────────────────────────
async function createContact() {

  // 1. Leemos los valores del formulario HTML
  const name      = document.getElementById('ct-name').value.trim();
  const country   = document.getElementById('ct-country').value;
  const cinScheme = document.getElementById('ct-cin-scheme').value;
  const cinValue  = document.getElementById('ct-cin').value.trim();
  const tinValue  = document.getElementById('ct-tin').value.trim();
  const transport = document.getElementById('ct-transport').value;
  const docType   = document.getElementById('ct-doctype').value;

  // 2. Validación mínima antes de llamar
  if (!name || !cinValue ) {
    toast('Rellena nombre, SIRET y NIF', 'warn');
    return;
  }

  // 3. Construimos el JSON que vamos a enviar
  //    Este es exactamente el body que verás en el panel derecho
  const payload = {
    contact: {
      name,
      country,
      currency:            'EUR',
      language:            'fr',
      is_client:           true,
      cin_scheme:          cinScheme,  // '0009' = SIRET
      cin_value:           cinValue,   // el SIRET de 14 dígitos
      transport_type_code: transport,  // 'peppol' para FR
      document_type_code:  docType,    // 'xml.ubl.invoice.frcius.v1'
    },
  };
  if (tinValue) {
  payload.contact.tin_scheme = 9957;
  payload.contact.tin_value  = tinValue;
}
  // 4. Llamamos a la API
  //    apiFetch construye la URL: APP.baseUrl + '/accounts/' + APP.accountId + '/contacts'
  const data = await apiFetch(
    'POST',
    `/accounts/${APP.accountId}/contacts`,
    payload
  );

  // 5. Si fue bien, guardamos el contacto en APP.contacts[]
  if (data?.contact) {
    APP.contacts.push(data.contact);

    // Actualizamos el sidebar y la lista de contactos
    updateSidebar();
    renderContactList();

    toast(`✅ Contacto creado — ID: ${data.contact.id}`);
  }
}

// ── Verificar si el contacto está en el Annuaire (Flux 14) ───
async function lookupAnnuaire() {
  const cinScheme = document.getElementById('ct-cin-scheme').value;
  const cinValue  = document.getElementById('ct-cin').value.trim();

  if (!cinValue) {
    toast('Introduce un SIRET primero', 'warn');
    return;
  }

  // El scheme va como número: '0009' → '9', '0002' → '2'
  const scheme = cinScheme === '0009' ? '9' : '2';

  const data = await apiFetch(
    'GET',
    `/directory/fr/${scheme}/${cinValue}`
  );

  if (data) {
    toast('✅ Empresa en el Annuaire — puede recibir facturas');
  } else {
    toast('❌ No está en el Annuaire — no le llegará Flux 1', 'err');
  }
}

// ── Renderizar lista de contactos creados ─────────────────────
function renderContactList() {
  const container = document.getElementById('contact-list');
  if (!container) return;

  if (!APP.contacts.length) {
    container.innerHTML = '<div style="color:var(--text3);font-size:12px;">Vacío — crea tu primer contacto arriba.</div>';
    return;
  }

  container.innerHTML = APP.contacts.map(c => `
    <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border);font-size:13px;">
      <span style="font-family:var(--mono);color:var(--accent);min-width:90px;">#${c.id}</span>
      <span style="flex:1;">${c.name}</span>
      <span style="font-family:var(--mono);font-size:11px;color:var(--text3);">${c.country.toUpperCase()}</span>
      <span style="font-family:var(--mono);font-size:11px;color:var(--text3);">${c.cin_value}</span>
    </div>
  `).join('');
}
