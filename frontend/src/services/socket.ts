import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/auth.store';

const SOCKET_URL = __DEV__
  ? 'http://10.0.2.2:4000'
  : 'https://your-api.com';

let socket: Socket | null = null;

export const initSocket = (): Socket => {
  const token = useAuthStore.getState().accessToken;

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5,
  });

  socket.on('connect', () => {
    console.log('[Socket] Connected:', socket?.id);
  });

  socket.on('connect_error', (err) => {
    console.error('[Socket] Connection error:', err.message);
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected:', reason);
  });

  return socket;
};

export const getSocket = (): Socket | null => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

// ─── Typed event emitters ────────────────────────────
export const socketEvents = {
  joinGroup:   (groupId: string) => socket?.emit('group:join', groupId),
  leaveGroup:  (groupId: string) => socket?.emit('group:leave', groupId),
  startTyping: (groupId: string) => socket?.emit('chat:typing', { groupId }),
  stopTyping:  (groupId: string) => socket?.emit('chat:stop_typing', { groupId }),
};
