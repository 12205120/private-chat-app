import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, 
  Video, 
  Mic, 
  Monitor, 
  Users, 
  X, 
  LogOut,
  MoreVertical,
  Paperclip,
  Smile,
  MicOff,
  VideoOff,
  KeyRound
} from 'lucide-react';
import { CONFIG } from './config';
import { useWebRTC } from './hooks/useWebRTC';

// Types
interface Message {
  from: string;
  text: string;
  time: string;
}

interface Message {
  from: string;
  text: string;
  time: string;
}

const App: React.FC = () => {
  const [userName, setUserName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [status, setStatus] = useState<'login' | 'chat'>('login');
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [error, setError] = useState('');
  const [callActive, setCallActive] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  
  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  // We'll init the hook after joining a room
  const { stream, remoteStream, startScreenShare } = useWebRTC(userName, roomCode);

  useEffect(() => {
    if (localVideoRef.current && stream) {
      localVideoRef.current.srcObject = stream;
    }
  }, [stream, status]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream, callActive]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleJoin = () => {
    if (!userName || !roomCode) {
      setError('Name and Secret Code are required.');
      return;
    }
    setError('');
    
    const socket = io(CONFIG.BACKEND_URL, { transports: ['websocket'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join-room', { name: userName, roomCode });
    });

    socket.on('joined-success', () => {
      setStatus('chat');
    });

    socket.on('error', (msg) => {
      setError(msg);
      socket.disconnect();
    });

    // Chat events
    socket.on('receive-message', (data: Message) => {
      setMessages(prev => [...prev, data]);
    });
  };

  const sendMessage = () => {
    if (!inputText.trim()) return;
    
    const msg: Message = {
      from: userName,
      text: inputText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    socketRef.current?.emit('send-message', msg);
    setMessages(prev => [...prev, msg]);
    setInputText('');
  };

  const toggleMic = () => {
    if (stream) {
      stream.getAudioTracks().forEach(track => track.enabled = !track.enabled);
      setIsMicMuted(!isMicMuted);
    }
  };

  const toggleCamera = () => {
    if (stream) {
      stream.getVideoTracks().forEach(track => track.enabled = !track.enabled);
      setIsCameraOff(!isCameraOff);
    }
  };

  const getInitials = (n: string) => n ? n[0].toUpperCase() : '?';

  return (
    <div className="app-container">
      <AnimatePresence mode="wait">
        {status === 'login' && (
          <div className="auth-overlay">
            <motion.div 
              key="login"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="auth-card"
            >
              <KeyRound className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--wa-accent)' }} />
              <h1 className="text-2xl font-bold mb-2">Connect via Code</h1>
              <p style={{ color: 'var(--wa-text-secondary)' }}>Enter a code to join a private room</p>
              
              <div className="space-y-4 mt-6">
                <input 
                  type="text"
                  placeholder="Your Name"
                  className="wa-input"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  style={{ margin: '10px 0' }}
                />
                <input 
                  type="text"
                  placeholder="Secret Room Code"
                  className="wa-input"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                  style={{ margin: '10px 0' }}
                />
              </div>

              {error && <p className="mb-4 text-sm" style={{ color: 'var(--danger)' }}>{error}</p>}
              
              <button onClick={handleJoin} className="wa-btn mt-4">
                JOIN PRIVATE ROOM
              </button>
            </motion.div>
          </div>
        )}

        {status === 'chat' && (
          <div className="flex w-full h-full overflow-hidden">
            {/* Sidebar */}
            <div className="sidebar">
              <div className="chat-header justify-between">
                <div className="avatar w-10 h-10">{getInitials(userName)}</div>
                <div className="flex gap-5 text-secondary">
                   <Users className="w-5 h-5 cursor-pointer hover:text-white" />
                   <MoreVertical className="w-5 h-5 cursor-pointer hover:text-white" />
                </div>
              </div>

              <div className="p-4 border-b border-wa-border">
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-wa-accent font-bold uppercase">Active Room</span>
                  <span className="text-lg font-mono text-white select-all">{roomCode}</span>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto">
                <div className={`chat-list-item active`}>
                  <div className="avatar">#</div>
                  <div className="flex-1 overflow-hidden">
                    <div className="flex justify-between items-center mb-0.5">
                      <span className="font-semibold text-sm">Room: {roomCode}</span>
                      <span className="text-[11px] text-wa-text-secondary">Active</span>
                    </div>
                    <p className="text-xs text-wa-text-secondary truncate">{messages[messages.length-1]?.text || 'Start chatting...'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Chat Area */}
            <div className="chat-area">
              <div className="chat-content">
                <div className="chat-header justify-between relative z-10">
                  <div className="flex items-center gap-3">
                    <div className="avatar w-10 h-10">#</div>
                    <div>
                      <h4 className="font-semibold text-sm">Room: {roomCode}</h4>
                      <p className="text-[11px] text-wa-accent">Connected</p>
                    </div>
                  </div>
                  <div className="flex gap-6 text-secondary items-center">
                    <button 
                      onClick={() => { toggleCamera(); setCallActive(true); }} 
                      className={`p-2 hover:bg-white/5 rounded-full ${isCameraOff ? 'text-danger' : ''}`}
                    >
                      {isCameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                    </button>
                    <button 
                      onClick={toggleMic} 
                      className={`p-2 hover:bg-white/5 rounded-full ${isMicMuted ? 'text-danger' : ''}`}
                    >
                      {isMicMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                    </button>
                    <button 
                      onClick={() => {
                        startScreenShare();
                        setIsScreenSharing(!isScreenSharing);
                      }} 
                      className={`p-2 hover:bg-white/5 rounded-full ${isScreenSharing ? 'text-wa-accent' : ''}`}
                    >
                      <Monitor className="w-5 h-5" />
                    </button>
                    <div className="w-[1px] h-6 bg-white/10 mx-1"></div>
                    <button onClick={() => window.location.reload()} className="p-2 hover:text-danger"><LogOut className="w-5 h-5" /></button>
                  </div>
                </div>

                {/* Call Overlay */}
                <AnimatePresence>
                  {callActive && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="bg-black/80 flex p-4 gap-4 overflow-hidden"
                    >
                      <div className="flex-1 bg-[#111b21] rounded-xl overflow-hidden relative aspect-video border border-white/10">
                        <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
                        <div className="absolute bottom-3 left-3 bg-black/40 px-2 py-1 rounded text-xs">Remote Participant</div>
                      </div>
                      <div className="w-64 bg-[#111b21] rounded-xl overflow-hidden relative border border-white/10">
                        <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover shadow-2xl" />
                        <div className="absolute bottom-3 left-3 bg-black/40 px-2 py-1 rounded text-xs">You</div>
                      </div>
                      <div className="flex flex-col gap-4 justify-center">
                        <button onClick={() => setCallActive(false)} className="p-4 bg-red-500 rounded-full text-white hover:scale-110 transition-transform" style={{ backgroundColor: 'var(--danger)' }}>
                           <X className="w-6 h-6" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Messages Container */}
                <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-2 scroll-smooth">
                   {messages.map((msg, i) => (
                      <div key={i} className={`bubble ${msg.from === userName ? 'sent' : 'received'}`}>
                        {msg.from !== userName && <p className="text-[10px] font-bold text-wa-accent mb-0.5">{msg.from}</p>}
                        <span>{msg.text}</span>
                        <span className="bubble-time">{msg.time}</span>
                      </div>
                   ))}
                   <div ref={messagesEndRef} />
                </div>

                {/* Footer Input */}
                <div className="chat-footer">
                  <Smile className="w-6 h-6 text-wa-text-secondary cursor-pointer" />
                  <Paperclip className="w-6 h-6 text-wa-text-secondary cursor-pointer" />
                  <div className="input-container">
                    <input 
                      type="text" 
                      placeholder="Type a message" 
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                    />
                  </div>
                  <button onClick={sendMessage} className="p-2 text-wa-accent hover:scale-110 transition">
                    <Send className="w-6 h-6" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
