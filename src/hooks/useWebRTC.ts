import { useState, useEffect, useRef } from 'react';
import Peer from 'simple-peer';
import { io, Socket } from 'socket.io-client';
import { CONFIG } from '../config';

export const useWebRTC = (userName: string, roomCode: string) => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [peers, setPeers] = useState<any[]>([]);
  const socketRef = useRef<Socket | null>(null);
  const peersRef = useRef<any[]>([]);

  useEffect(() => {
    if (!userName || !roomCode) return;
    
    // Connect with WebSocket to avoid polling issues
    socketRef.current = io(CONFIG.BACKEND_URL, { transports: ['websocket'] });

    navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then((currentStream) => {
      setStream(currentStream);

      socketRef.current?.on('signal', ({ from, signal }) => {
        const item = peersRef.current.find(p => p.peerID === from);
        if (item) {
          item.peer.signal(signal);
        } else {
          // Create new peer for the signal (caller)
          const peer = createPeer(from, socketRef.current!.id as string, currentStream);
          peersRef.current.push({
            peerID: from,
            peer,
          });
          setPeers(prev => [...prev, peer]);
          peer.signal(signal);
        }
      });
    });

    return () => {
      socketRef.current?.disconnect();
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [userName, roomCode]);

  const createPeer = (userToSignal: string, _callerID: string, stream: MediaStream) => {
    const peer = new Peer({
      initiator: true,
      trickle: false,
      stream,
    });

    peer.on('signal', signal => {
      socketRef.current?.emit('signal', { to: userToSignal, signal });
    });

    peer.on('stream', stream => {
      setRemoteStream(stream);
    });

    return peer;
  };

  const startScreenShare = async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      if (stream) {
        const videoTrack = screenStream.getVideoTracks()[0];
        peersRef.current.forEach(p => {
          p.peer.replaceTrack(stream.getVideoTracks()[0], videoTrack, stream);
        });
        setStream(screenStream);
      }
    } catch (err) {
      console.error("Screen share failed", err);
    }
  };

  return {
    stream,
    remoteStream,
    peers,
    startScreenShare,
    socket: socketRef.current
  };
};
