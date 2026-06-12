const prisma = require('../config/prisma');
const { createError } = require('../middleware/error.middleware');
const { getIO } = require('../socket');

const sendRequest = async (req, res, next) => {
  try {
    const { username } = req.body;
    const senderId = req.user.id;

    const receiver = await prisma.user.findUnique({ where: { username } });
    if (!receiver) return next(createError('User not found', 404));
    if (receiver.id === senderId) return next(createError('Cannot add yourself'));

    // Check existing friendship
    const existing = await prisma.friendship.findFirst({
      where: {
        OR: [
          { userAId: senderId, userBId: receiver.id },
          { userAId: receiver.id, userBId: senderId },
        ],
      },
    });
    if (existing) return next(createError('Already friends'));

    const request = await prisma.friendRequest.upsert({
      where: { senderId_receiverId: { senderId, receiverId: receiver.id } },
      create: { senderId, receiverId: receiver.id, status: 'PENDING' },
      update: { status: 'PENDING' },
      include: {
        sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    // Notify receiver via socket
    const io = getIO();
    io.to(`user:${receiver.id}`).emit('friend:request', request);

    res.status(201).json(request);
  } catch (err) {
    next(err);
  }
};

const respondToRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const { action } = req.body; // 'accept' | 'reject'
    const userId = req.user.id;

    const request = await prisma.friendRequest.findUnique({ where: { id: requestId } });
    if (!request) return next(createError('Request not found', 404));
    if (request.receiverId !== userId) return next(createError('Unauthorized', 403));
    if (request.status !== 'PENDING') return next(createError('Request already handled'));

    if (action === 'accept') {
      const [updatedRequest] = await prisma.$transaction([
        prisma.friendRequest.update({
          where: { id: requestId },
          data: { status: 'ACCEPTED' },
        }),
        prisma.friendship.create({
          data: { userAId: request.senderId, userBId: userId },
        }),
      ]);

      const io = getIO();
      io.to(`user:${request.senderId}`).emit('friend:accepted', {
        friendId: userId,
        user: req.user,
      });

      return res.json({ message: 'Friend request accepted', request: updatedRequest });
    }

    const updated = await prisma.friendRequest.update({
      where: { id: requestId },
      data: { status: 'REJECTED' },
    });

    res.json({ message: 'Friend request rejected', request: updated });
  } catch (err) {
    next(err);
  }
};

const getFriends = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const friendships = await prisma.friendship.findMany({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
      include: {
        userA: { select: { id: true, username: true, displayName: true, avatarUrl: true, isOnline: true, lastSeen: true } },
        userB: { select: { id: true, username: true, displayName: true, avatarUrl: true, isOnline: true, lastSeen: true } },
      },
    });

    const friends = friendships.map(f => f.userAId === userId ? f.userB : f.userA);
    res.json(friends);
  } catch (err) {
    next(err);
  }
};

const getPendingRequests = async (req, res, next) => {
  try {
    const requests = await prisma.friendRequest.findMany({
      where: { receiverId: req.user.id, status: 'PENDING' },
      include: {
        sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(requests);
  } catch (err) {
    next(err);
  }
};

const removeFriend = async (req, res, next) => {
  try {
    const { friendId } = req.params;
    const userId = req.user.id;

    await prisma.friendship.deleteMany({
      where: {
        OR: [
          { userAId: userId, userBId: friendId },
          { userAId: friendId, userBId: userId },
        ],
      },
    });

    res.json({ message: 'Friend removed' });
  } catch (err) {
    next(err);
  }
};

const searchUsers = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) return res.json([]);

    const users = await prisma.user.findMany({
      where: {
        AND: [
          { id: { not: req.user.id } },
          {
            OR: [
              { username:    { contains: q, mode: 'insensitive' } },
              { displayName: { contains: q, mode: 'insensitive' } },
            ],
          },
        ],
      },
      select: { id: true, username: true, displayName: true, avatarUrl: true },
      take: 20,
    });

    res.json(users);
  } catch (err) {
    next(err);
  }
};

module.exports = { sendRequest, respondToRequest, getFriends, getPendingRequests, removeFriend, searchUsers };
