const { Server } = require('socket.io');
const { verifyAccessToken } = require('../utils/jwt');
const prisma = require('../config/prisma');
const logger = require('../utils/logger');

let io;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
  });

  // ─── Auth middleware ─────────────────────────────────
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication required'));

      const payload = verifyAccessToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, username: true, displayName: true, avatarUrl: true },
      });
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  // ─── Connection handler ──────────────────────────────
  io.on('connection', async (socket) => {
    const userId = socket.user.id;
    logger.info(`Socket connected: ${socket.user.username} (${socket.id})`);

    // Join personal room for direct notifications
    socket.join(`user:${userId}`);

    // Join all group rooms the user belongs to
    const memberships = await prisma.groupMember.findMany({
      where: { userId },
      select: { groupId: true },
    });
    memberships.forEach(m => socket.join(`group:${m.groupId}`));

    // Mark user online
    await prisma.user.update({
      where: { id: userId },
      data: { isOnline: true },
    });

    // Notify friends of online status
    socket.broadcast.to(`user:${userId}`).emit('user:online', { userId });

    // ─── Group room management ───────────────────────
    socket.on('group:join', (groupId) => {
      socket.join(`group:${groupId}`);
    });

    socket.on('group:leave', (groupId) => {
      socket.leave(`group:${groupId}`);
    });

    // ─── Typing indicators ───────────────────────────
    socket.on('chat:typing', ({ groupId }) => {
      socket.to(`group:${groupId}`).emit('chat:typing', {
        groupId,
        user: socket.user,
      });
    });

    socket.on('chat:stop_typing', ({ groupId }) => {
      socket.to(`group:${groupId}`).emit('chat:stop_typing', {
        groupId,
        userId,
      });
    });

    // ─── Disconnect ──────────────────────────────────
    socket.on('disconnect', async () => {
      logger.info(`Socket disconnected: ${socket.user.username}`);

      // Wait a moment — user may reconnect immediately
      setTimeout(async () => {
        const sockets = await io.in(`user:${userId}`).fetchSockets();
        if (sockets.length === 0) {
          await prisma.user.update({
            where: { id: userId },
            data: { isOnline: false, lastSeen: new Date() },
          });
          io.emit('user:offline', { userId });
        }
      }, 5000);
    });
  });

  logger.info('Socket.io initialized');
  return io;
};

const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

module.exports = { initSocket, getIO };
