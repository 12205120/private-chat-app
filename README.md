# Private Chat App (Real-Time WebRTC & Socket.io)

<p>
  <img src="https://img.shields.io/badge/TypeScript-0B1221?style=flat-square&logo=typescript&logoColor=3B82F6" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React%2019-0B1221?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-0B1221?style=flat-square&logo=vite&logoColor=8B5CF6" alt="Vite" />
  <img src="https://img.shields.io/badge/Node.js-0B1221?style=flat-square&logo=nodedotjs&logoColor=4ADE80" alt="Node.js" />
  <img src="https://img.shields.io/badge/Socket.io-0B1221?style=flat-square&logo=socketdotio&logoColor=F8FAFC" alt="Socket.io" />
</p>

## Project Overview

A full-stack room-based real-time messaging and WebRTC calling application built with **React 19, TypeScript, Vite, Node.js, Express 5, Socket.io, and `simple-peer`**. Users join private rooms using a display name and room code to exchange room-scoped messages and negotiate peer-to-peer WebRTC mesh connections.

## Key Features

- **Room-Based Sessions**: Join rooms with a name and room code; server tracks active sessions in memory (`Map`).
- **WebRTC Mesh Signaling (`backend/index.js`, `src/hooks/useWebRTC.ts`)**: Handles `join-room`, `user-joined`, `joined-success`, and `signal` events to establish peer-to-peer connections.
- **Call Negotiation**: Supports `call-request` / `incoming-call` and `call-response` signaling flows.
- **Scoped Real-Time Chat**: Broadcasts `send-message` events scoped strictly to the sender's room.
- **Modern Frontend**: React 19 + TypeScript + Vite with Framer Motion animations and Lucide icons.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Framer Motion, Lucide React, `simple-peer`, `socket.io-client`
- **Backend**: Node.js, Express 5, Socket.io 4, CORS

## Project Structure

```text
private-chat-app/
├── backend/
│   ├── index.js         # Express + Socket.io signaling & chat server
│   └── package.json
├── src/
│   ├── hooks/
│   │   └── useWebRTC.ts # WebRTC peer connection hook
│   ├── App.tsx
│   ├── config.ts
│   └── main.tsx
├── package.json
└── vite.config.ts
```

## Installation & Execution

1. Clone the repository:
   ```bash
   git clone https://github.com/12205120/private-chat-app.git
   cd private-chat-app
   ```
2. Install frontend and backend dependencies:
   ```bash
   npm install
   npm --prefix backend install
   ```
3. Run both frontend and signaling server together:
   ```bash
   npm run dev:all
   ```
   Or run separately:
   ```bash
   npm run server   # nodemon backend/index.js
   npm run dev      # Vite dev server
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Limitations & Future Improvements

- **In-Memory Session State**: Active rooms live in a Node `Map`, so sessions reset on server restart and do not scale across multiple server instances without a shared adapter (e.g., Redis).
- **Open CORS Policy**: Socket.io CORS is currently set to `origin: "*"` — restrict to explicit frontend origins before production deployment.
- **TURN Server & Auth**: Add TURN relay configuration for stricter NAT networks, room access validation, and automated disconnect cleanup tests.

## Author

**Shaik Rameez** — [GitHub @12205120](https://github.com/12205120)
