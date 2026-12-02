const http = require('http');
const fs = require('fs');
const WebSocket = require('ws');

const srv = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(fs.readFileSync(__dirname + '/index.html'));
});

const wss = new WebSocket.Server({ server: srv });
const rooms = {};

function broadcastAlts(room) {
  if (!rooms[room]) return;
  const alts = rooms[room].filter(c => c.role === 'alt').map(c => c.name);
  const msg = JSON.stringify({ type: 'alts', list: alts });
  rooms[room].forEach(c => { if (c.readyState === 1) c.send(msg); });
}

wss.on('connection', (ws) => {
  ws.room = null;
  ws.role = 'web';
  ws.name = '';

  ws.on('message', (raw) => {
    try {
      const d = JSON.parse(raw);
      if (d.type === 'join' && d.room) {
        ws.room = String(d.room).slice(0, 20);
        ws.role = d.role === 'alt' ? 'alt' : 'web';
        ws.name = String(d.name || 'Alt').slice(0, 30);
        rooms[ws.room] = rooms[ws.room] || [];
        if (!rooms[ws.room].includes(ws)) rooms[ws.room].push(ws);
        broadcastAlts(ws.room);
      } else if (d.type === 'cmd' && ws.room && rooms[ws.room]) {
        rooms[ws.room].forEach((c) => {
          if (c !== ws && c.readyState === 1) {
            if (!d.target || d.target === 'ALL' || c.name === d.target) {
              c.send(JSON.stringify(d));
            }
          }
        });
      }
    } catch (e) {}
  });

  ws.on('close', () => {
    if (ws.room && rooms[ws.room]) {
      rooms[ws.room] = rooms[ws.room].filter(c => c !== ws);
      broadcastAlts(ws.room);
    }
  });
});

srv.listen(process.env.PORT || 3000);
