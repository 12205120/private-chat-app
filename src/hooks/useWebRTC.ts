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

  const initMedia = async (video: boolean, audio: boolean) => {
    try {
      // Permission prompt only when this is called
      const currentStream = await navigator.mediaDevices.getUserMedia({ video, audio });
      setStream(currentStream);

      // If we already have Peers, they should get the tracks
      currentStream.getTracks().forEach(track => {
        peersRef.current.forEach(p => {
          p.peer.addTrack(track, currentStream);
        });
      });

      // Handle signaling for future connections
      socketRef.current?.on('signal', ({ from, signal }) => {
        const item = peersRef.current.find(p => p.peerID === from);
        if (item) {
          item.peer.signal(signal);
        } else {
          const peer = createPeer(from, socketRef.current!.id as string, currentStream);
          peersRef.current.push({ peerID: from, peer });
          setPeers(prev => [...prev, peer]);
          peer.signal(signal);
        }
      });

      return currentStream;
    } catch (err) {
      console.error("Media initialization failed", err);
      return null;
    }
  };

  useEffect(() => {
    if (!userName || !roomCode) return;
    
    // Connect with WebSocket to avoid polling issues
    if (!socketRef.current) {
      socketRef.current = io(CONFIG.BACKEND_URL, { transports: ['websocket'] });
    }

    return () => {
      // Don't disconnect socket on every re-render, only on cleanup
    };
  }, [userName, roomCode]);

  // Separate cleanup for session end
  useEffect(() => {
    return () => {
      socketRef.current?.disconnect();
      if (stream) {
        stream.getTracks().forEach(track => {
          track.stop();
          track.enabled = false;
        });
      }
    };
  }, []);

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
    initMedia,
    socket: socketRef.current
  };
};
