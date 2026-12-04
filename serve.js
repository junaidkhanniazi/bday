// Chhota static server - GLB files ko file:// se load nahi kiya ja sakta,
// isliye site hamesha isi ke through kholo:  node serve.js
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 4321;
const TYPES = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css',
  '.glb':'model/gltf-binary', '.gltf':'model/gltf+json', '.bin':'application/octet-stream',
  '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp',
  '.mp3':'audio/mpeg', '.json':'application/json', '.svg':'image/svg+xml',
};

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const rel = url === '/' ? 'index.html' : url.replace(/^\/+/, '');
  const file = path.join(__dirname, rel);

  // directory se bahar jaane ki koshish rok do
  if (!file.startsWith(__dirname)) { res.writeHead(403).end('nope'); return; }

  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, {'Content-Type':'text/plain'}).end('404 ' + rel); return; }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
  });
}).listen(PORT, () => console.log('http://localhost:' + PORT));
