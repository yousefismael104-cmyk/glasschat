const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const users = new Map();

app.get("/", (req, res) => res.sendFile(__dirname + "/index.html"));
app.get("/manifest.json", (req, res) => res.sendFile(__dirname + "/manifest.json"));
app.get("/sw.js", (req, res) => res.sendFile(__dirname + "/sw.js"));

function broadcastUsers() {
  const list = Array.from(users.entries()).map(([id, name]) => ({ id, name }));
  io.emit('users', list);
}

io.on('connection', (socket) => {
  socket.on('join', (name) => {
    users.set(socket.id, name);
    broadcastUsers();
    socket.broadcast.emit('sys', name + ' è entrato');
  });
  socket.on('msg', (d) => {
    const t = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    io.emit('msg', { ...d, id: socket.id, time: t });
  });
  socket.on('game', (d) => io.emit('game', { ...d, from: users.get(socket.id) }));
  socket.on('call', (d) => io.to(d.to).emit('call', { ...d, from: socket.id, name: users.get(socket.id) }));
  socket.on('ans', (d) => io.to(d.to).emit('ans', d));
  socket.on('ice', (d) => io.to(d.to).emit('ice', d));
  socket.on('end', (d) => { if (d.to) io.to(d.to).emit('end'); });
  socket.on('disconnect', () => {
    const n = users.get(socket.id);
    if (n) {
      users.delete(socket.id);
      broadcastUsers();
      io.emit('sys', n + ' è uscito');
    }
  });
});

server.listen(3000, '0.0.0.0', () => console.log('Server attivo su porta 3000'));
