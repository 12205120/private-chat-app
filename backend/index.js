const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// State: active sessions
const sessions = new Map(); // socket.id -> { name, roomCode }

io.on('connection', (socket) => {
  console.log('New connection:', socket.id);

  socket.on('join-room', ({ name, roomCode }) => {
    if (!name || !roomCode) {
      socket.emit('error', 'Name and Code are required.');
      return;
    }

    sessions.set(socket.id, { name, roomCode });
    socket.join(roomCode);
    
    console.log(`${name} joined room: ${roomCode}`);
    
    // Notify others in the room
    socket.to(roomCode).emit('user-joined', { id: socket.id, name });
    
    // Send current participants in room (for WebRTC Mesh)
    const clients = io.sockets.adapter.rooms.get(roomCode);
    const otherUsers = Array.from(clients || []).filter(id => id !== socket.id);
    socket.emit('joined-success', { otherUsers });
  });

  // Signaling logic (scoped to room)
  socket.on('signal', ({ to, signal }) => {
    io.to(to).emit('signal', { from: socket.id, signal });
  });

  // Call Initiation Request
  socket.on('call-request', ({ to, fromName }) => {
    io.to(to).emit('incoming-call', { fromId: socket.id, fromName });
  });

  socket.on('call-response', ({ to, accepted }) => {
    io.to(to).emit('call-response', { accepted, fromId: socket.id });
  });

  // Chat logic (scoped to room)
  socket.on('send-message', (data) => {
    const session = sessions.get(socket.id);
    if (session) {
      socket.to(session.roomCode).emit('receive-message', {
        ...data,
        from: session.name
      });
    }
  });

  socket.on('disconnect', () => {
    const session = sessions.get(socket.id);
    if (session) {
      socket.to(session.roomCode).emit('user-left', socket.id);
      sessions.delete(socket.id);
    }
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3001;
const HOST = '0.0.0.0';
server.listen(PORT, HOST, () => {
  console.log(`Code-based signaling server running on http://${HOST}:${PORT}`);
});
