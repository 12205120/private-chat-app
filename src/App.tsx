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
  KeyRound,
  ArrowLeft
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
  const [preferredSide, setPreferredSide] = useState<'left' | 'right'>('right');
  const [incomingCall, setIncomingCall] = useState<{ fromId: string, fromName: string } | null>(null);
  const [isCalling, setIsCalling] = useState(false);
  const [mobileView, setMobileView] = useState<'sidebar' | 'chat'>('sidebar');
  
  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  // We'll init the hook after joining a room
  const { stream, remoteStream, startScreenShare, initMedia } = useWebRTC(userName, roomCode);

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
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (status === 'chat') {
        const msg = "Are you sure? Your chat history will be deleted.";
        e.returnValue = msg;
        return msg;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [status]);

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
      setMobileView('chat');
    });

    socket.on('error', (msg) => {
      setError(msg);
      socket.disconnect();
    });

    // Call Events
    socket.on('incoming-call', (data) => {
      if (data.fromId !== socket.id) {
        setIncomingCall(data);
      }
    });

    socket.on('call-response', ({ accepted }) => {
      setIsCalling(false);
      if (accepted) {
        initMedia(true, true);
        setIsCameraOff(false);
        setCallActive(true);
      } else {
        setCallActive(false);
      }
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

  const toggleMic = async () => {
    if (!stream) {
      await initMedia(false, true);
      setIsMicMuted(false);
      return;
    }
    const audioTrack = stream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setIsMicMuted(!audioTrack.enabled);
    }
  };

  const toggleCamera = async () => {
    if (!stream || stream.getVideoTracks().length === 0) {
      await initMedia(true, isMicMuted ? false : true);
      setIsCameraOff(false);
      setCallActive(true);
      return;
    }
    const videoTrack = stream.getVideoTracks()[0];
    if (videoTrack) {
      const newState = !videoTrack.enabled;
      videoTrack.enabled = newState;
      setIsCameraOff(!newState);
      setCallActive(newState);
    } else {
       // Send call request to others in the room
       socketRef.current?.emit('call-request', { to: roomCode, fromName: userName });
       setIsCalling(true);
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
              
              <div className="flex gap-4 p-2 bg-white/5 rounded-lg mb-4">
                 <button 
                  onClick={() => setPreferredSide('left')}
                  className={`flex-1 p-2 rounded ${preferredSide === 'left' ? 'bg-wa-accent text-dark' : 'bg-transparent'}`}
                 >
                   Chat Left
                 </button>
                 <button 
                  onClick={() => setPreferredSide('right')}
                  className={`flex-1 p-2 rounded ${preferredSide === 'right' ? 'bg-wa-accent text-dark' : 'bg-transparent'}`}
                 >
                   Chat Right
                 </button>
              </div>

              <button onClick={handleJoin} className="wa-btn mt-4">
                JOIN PRIVATE ROOM
              </button>
            </motion.div>
          </div>
        )}

        {status === 'chat' && (
          <div className="flex w-full h-full overflow-hidden">
            {/* Sidebar */}
            <div className={`sidebar ${mobileView === 'chat' ? 'hidden' : ''}`}>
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
                    <button className="back-btn" onClick={() => setMobileView('sidebar')}>
                      <ArrowLeft className="w-6 h-6" />
                    </button>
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

                {/* WhatsApp-Style Call Overlay */}
                <AnimatePresence>
                  {callActive && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="call-overlay"
                    >
                      {/* Name Header */}
                      <div className="call-user-name">
                        <h2>{roomCode}</h2>
                        <p className="call-status">WhatsApp Video Call...</p>
                      </div>

                      {/* Remote Video (Full Screen) */}
                      <div className="remote-video-container">
                        {isCalling && (
                          <div className="flex flex-col items-center gap-4 z-20">
                            <div className="avatar w-24 h-24 text-4xl animate-pulse">{getInitials(roomCode)}</div>
                            <p className="text-white text-xl font-medium">Calling {roomCode}...</p>
                            <p className="text-wa-text-secondary">Ringing...</p>
                          </div>
                        )}
                        {remoteStream && !isCalling ? (
                          <video ref={remoteVideoRef} autoPlay playsInline className="remote-video" />
                        ) : !isCalling ? (
                          <div className="flex flex-col items-center gap-4">
                            <div className="avatar w-24 h-24 text-4xl">{getInitials(roomCode)}</div>
                            <p className="text-wa-text-secondary animate-pulse">Waiting for participant...</p>
                          </div>
                        ) : null}
                      </div>

                      {/* Local Video (Floating PiP) */}
                      <div className="local-video-pip">
                        <video ref={localVideoRef} autoPlay playsInline muted />
                        {(isCameraOff || isCalling) && (
                           <div className="absolute inset-0 flex items-center justify-center bg-[#111b21]">
                              <VideoOff className="w-8 h-8 text-wa-text-secondary" />
                           </div>
                        )}
                      </div>

                      {/* Floating Control Bar */}
                      <div className="call-controls">
                        <button 
                          onClick={toggleMic} 
                          className={`call-btn ${!isMicMuted ? 'active' : ''}`}
                        >
                          {isMicMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                        </button>
                        
                        <button 
                          onClick={toggleCamera} 
                          className={`call-btn ${!isCameraOff ? 'active' : ''}`}
                        >
                          {isCameraOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
                        </button>

                        <button 
                          onClick={() => {
                            setCallActive(false);
                            setIsCalling(false);
                            if (stream) {
                               stream.getTracks().forEach(t => { t.stop(); t.enabled = false; });
                            }
                          }} 
                          className="call-btn danger"
                        >
                           <X className="w-8 h-8" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Incoming Call Modal */}
                <AnimatePresence>
                   {incomingCall && (
                     <motion.div 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
                     >
                        <div className="bg-[#111b21] p-8 rounded-2xl border border-wa-accent/30 text-center max-w-sm w-full shadow-2xl">
                           <div className="avatar w-20 h-20 mx-auto mb-4 text-2xl">{getInitials(incomingCall.fromName)}</div>
                           <h3 className="text-xl font-bold mb-1">{incomingCall.fromName}</h3>
                           <p className="text-wa-text-secondary mb-8">Incoming WhatsApp Video Call...</p>
                           
                           <div className="flex gap-4">
                              <button 
                                onClick={() => {
                                   socketRef.current?.emit('call-response', { to: roomCode, accepted: false });
                                   setIncomingCall(null);
                                }}
                                className="flex-1 p-4 bg-red-500 rounded-xl hover:bg-red-600 transition"
                              >
                                 <X className="w-6 h-6 mx-auto" />
                              </button>
                              <button 
                                onClick={() => {
                                   socketRef.current?.emit('call-response', { to: roomCode, accepted: true });
                                   initMedia(true, true);
                                   setIncomingCall(null);
                                   setIsCameraOff(false);
                                   setCallActive(true);
                                }}
                                className="flex-1 p-4 bg-wa-accent text-dark rounded-xl hover:bg-wa-accent-dark transition"
                              >
                                 <Video className="w-6 h-6 mx-auto" />
                              </button>
                           </div>
                        </div>
                     </motion.div>
                   )}
                </AnimatePresence>

                {/* Messages Container */}
                <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-2 scroll-smooth">
                   {messages.map((msg, i) => {
                      const isMe = msg.from === userName;
                      // Logic: If 'isMe' and preferred is 'right', use 'sent' (right).
                      // If 'isMe' and preferred is 'left', use 'sent' (but CSS will push it left).
                      // Actually, let's keep it simple: 
                      // 'sent' is for YOUR messages, 'received' is for OTHERS.
                      // Then we update CSS based on the 'preferredSide' global state.
                      return (
                        <div key={i} className={`bubble ${isMe ? 'sent' : 'received'} side-${preferredSide}`}>
                          {!isMe && <p className="text-[10px] font-bold text-wa-accent mb-0.5">{msg.from}</p>}
                          <span>{msg.text}</span>
                          <span className="bubble-time">{msg.time}</span>
                        </div>
                      );
                   })}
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
