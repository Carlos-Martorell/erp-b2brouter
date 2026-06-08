# ERP Simulado — B2Brouter France
Herramienta de práctica para integrar la API de facturación electrónica francesa.

---

## 1. Verificar Node.js (y resolver CORS)

Abre una terminal y ejecuta:
```bash
node --version
```

- Si ves algo como `v18.x.x` → tienes Node. Usa el proxy (ver sección 3).
- Si ves `command not found` → instala Node sin sudo:
  ```bash
  curl -fsSL https://fnm.vercel.app/install | bash   # instala fnm (gestor de versiones)
  source ~/.bashrc
  fnm install 20
  ```

> **¿Por qué hace falta esto?**
> El navegador bloquea las llamadas fetch a api-staging.b2brouter.net cuando el HTML
> se abre como archivo local (política CORS). El proxy de Node actúa de intermediario:
> el navegador le habla al proxy en localhost, y el proxy reenvía a B2Brouter sin restricciones.

---

## 2. Estructura del proyecto

```
erp-b2brouter/
│
├── index.html          ← La app. Importa todos los JS y el CSS.
├── proxy.js            ← Proxy local Node (resuelve CORS). Arráncalo antes de abrir la app.
├── README.md           ← Este archivo.
│
├── css/
│   └── styles.css      ← Todo el diseño visual.
│
└── js/
    ├── config.js       ← API key, base URL, versión. Edita esto primero.
    ├── api.js          ← fetch() centralizado. Todos los archivos llaman a esto.
    ├── ui.js           ← Log panel, toasts, renderizado de resultados.
    ├── accounts.js     ← Paso 1: crear cuenta de empresa (POST /accounts).
    ├── dgfip.js        ← Paso 2: activar DGFiP + Annuaire (POST /tax_report_settings).
    ├── contacts.js     ← Paso 3: crear contacto + lookup Annuaire (Flux 14).
    ├── invoices.js     ← Paso 4: emitir factura JSON (POST /invoices).
    └── lifecycle.js    ← Flux 6: leer estados de facturas y tax reports.
```

**Cada archivo JS = un concepto de la reforma francesa.**
Cuando un partner te pregunte por el Flux 6, abres `lifecycle.js` y ahí está todo.

---

## 3. Arrancar el proyecto

```bash
# Terminal 1 — arranca el proxy (mantenerlo abierto mientras usas la app)
node proxy.js

# Terminal 2 — abre el proyecto en VS Code
code .
```

Luego abre `index.html` con Live Server (botón derecho → Open with Live Server).
O simplemente abre el archivo en el navegador: `Ctrl+O` → selecciona `index.html`.

> El proxy escucha en http://localhost:3000. La app ya está configurada para usarlo.

---

## 4. Configurar tu API key

Edita `js/config.js` y pon tu API key de staging:
```js
API_KEY: 'tu-api-key-aqui',
```

---

## 5. Flujo de trabajo (los 4 pasos)

```
Paso 1 → accounts.js    Crear empresa          POST /accounts
Paso 2 → dgfip.js       Activar DGFiP          POST /accounts/{id}/tax_report_settings
Paso 3 → contacts.js    Crear contacto         POST /accounts/{id}/contacts
Paso 4 → invoices.js    Emitir factura JSON    POST /accounts/{id}/invoices
         lifecycle.js   Ver estado Flux 6      GET  /invoices/{id}
```

---

## 6. Qué flux se activa con cada acción

| Acción en la app             | Flux DGFiP                        |
|------------------------------|-----------------------------------|
| Activar DGFiP (paso 2)       | Flux 13 — registro en Annuaire    |
| Verificar contacto           | Flux 14 — consulta Annuaire       |
| Emitir factura FR→FR         | Flux 1 — e-invoicing B2B          |
| Emitir factura FR→extranjero | Flux 10.1 — cross-border          |
| Emitir factura B2C           | Flux 10.3 — e-reporting B2C       |
| Ver estado factura           | Flux 6 — ciclo de vida (CDAR)     |

---

## 7. Errores frecuentes y qué significan

| Error                    | Causa más probable                                      |
|--------------------------|---------------------------------------------------------|
| HTTP 422 en POST invoice | Falta remittance_information, payment_method_text o payment_terms |
| HTTP 422 en DGFiP        | SIREN/SIRET inválido o ya registrado con otra PA        |
| Factura en estado error  | CDV negativo de la DGFiP (llega ~24h después). Normal. |
| in_dgfip_annuaire: false | El contacto no está registrado en el Annuaire          |
| CORS error en navegador  | El proxy no está arrancado (node proxy.js)             |
