const http = require('http');
const WebSocket = require('ws');

const srv = http.createServer((req, res) => {
  res.writeHead(200);
  res.end('ok');
});

const wss = new WebSocket.Server({ server: srv });
const rooms = {};

wss.on('connection', (ws) => {
  ws.room = null;
  ws.on('message', (raw) => {
    try {
      const data = JSON.parse(raw);
      if (data.type === 'join' && data.room) {
        ws.room = String(data.room).slice(0, 20);
        rooms[ws.room] = rooms[ws.room] || [];
        if (!rooms[ws.room].includes(ws)) rooms[ws.room].push(ws);
      } else if (data.type === 'cmd' && ws.room && rooms[ws.room]) {
        rooms[ws.room].forEach((client) => {
          if (client !== ws && client.readyState === 1) {
            client.send(JSON.stringify(data));
          }
        });
      }
    } catch (e) {}
  });

  ws.on('close', () => {
    if (ws.room && rooms[ws.room]) {
      rooms[ws.room] = rooms[ws.room].filter((c) => c !== ws);
    }
  });
});

srv.listen(process.env.PORT || 3000);
