// proxy.js — Proxy local para resolver CORS con api-staging.b2brouter.net
// Uso: node proxy.js
// Escucha en http://localhost:3000 y reenvía a https://api-staging.b2brouter.net

const http = require('http');
const https = require('https');

const PORT = 3000;
const TARGET_HOST = 'api-staging.b2brouter.net';

const server = http.createServer((req, res) => {
  // Cabeceras CORS: permite que el navegador haga fetch a localhost:3000
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-B2B-API-Key, X-B2B-API-Version, Accept');

  // Los navegadores envían OPTIONS antes de POST — responder rápido
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  console.log(`→ ${req.method} ${req.url}`);

  // Recoge el body de la petición entrante
  let body = [];
  req.on('data', chunk => body.push(chunk));
  req.on('end', () => {
    const bodyBuffer = Buffer.concat(body);

    // Opciones para la petición saliente a B2Brouter
    const options = {
      hostname: TARGET_HOST,
      path: req.url,
      method: req.method,
      headers: {
        ...req.headers,
        host: TARGET_HOST,  // sobreescribir host para que B2Brouter lo acepte
      },
    };

    const proxyReq = https.request(options, (proxyRes) => {
      console.log(`← ${proxyRes.statusCode} ${req.url}`);
      res.writeHead(proxyRes.statusCode, proxyRes.headers);
      proxyRes.pipe(res);
    });

    proxyReq.on('error', (err) => {
      console.error('Error de proxy:', err.message);
      res.writeHead(502);
      res.end(JSON.stringify({ error: 'Proxy error', detail: err.message }));
    });

    if (bodyBuffer.length > 0) proxyReq.write(bodyBuffer);
    proxyReq.end();
  });
});

server.listen(PORT, () => {
  console.log(`\n✅ Proxy arrancado en http://localhost:${PORT}`);
  console.log(`   Reenviando a https://${TARGET_HOST}\n`);
  console.log('   Deja esta terminal abierta mientras usas la app.');
  console.log('   Para parar: Ctrl+C\n');
});
