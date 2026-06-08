// ─────────────────────────────────────────────────────────────
//  api.js
//  Una sola función: apiFetch()
//  Todos los módulos (contacts.js, invoices.js...) la usan.
//  Si cambias la URL base o los headers, solo tocas este archivo.
// ─────────────────────────────────────────────────────────────

async function apiFetch(method, path, body = null) {

  // 1. Comprobación: sin API key y accountId no hacemos nada
  const err = isReady();  // viene de config.js
  if (err) {
    toast(err, 'warn');
    return null;
  }

  // 2. Construimos la URL completa
  //    APP.baseUrl = 'https://api-staging.b2brouter.net'
  //    path        = '/accounts/83428/contacts'
  //    resultado   = 'https://api-staging.b2brouter.net/accounts/83428/contacts'
  const url = APP.baseUrl + path;

  // 3. Opciones del fetch: método, headers y body
  const options = {
    method,
    headers: {
      'X-B2B-API-Key':     APP.apiKey,
      'X-B2B-API-Version': APP.apiVersion,
      'Content-Type':      'application/json',
      'Accept':            'application/json',
    },
  };

  // Solo añadimos body si hay datos que enviar (GET no lleva body)
  if (body) {
    options.body = JSON.stringify(body);
  }

  try {
    // 4. Llamada real a la API
    const response = await fetch(url, options);
    const text     = await response.text();

    // 5. Intentamos parsear como JSON
    //    Si B2Brouter devuelve algo raro, lo dejamos como texto
    let data;
    try { data = JSON.parse(text); } catch { data = text; }

    // 6. Mostramos en el panel derecho lo que enviamos y lo que recibimos
    //    addRRBlock está definido en index.html
    addRRBlock(method, path, body ?? '(sin body)', data, response.status);

    // 7. Si fue bien (2xx) devolvemos los datos
    //    Si fue mal (4xx, 5xx) devolvemos null — cada módulo decide qué hacer
    if (response.ok) {
      return data;
    } else {
      return null;
    }

  } catch (networkErr) {
    // Error de red: CORS bloqueado, sin conexión, etc.
    addRRBlock(method, path, body ?? '(sin body)', {
      error: 'Error de red',
      detalle: networkErr.message,
      solución: 'Abre Chrome con: open -na "Google Chrome" --args --disable-web-security --user-data-dir="/tmp/chrome-dev"'
    }, 0);
    return null;
  }
}
