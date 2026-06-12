const prisma = require('../config/prisma');
const { createError } = require('../middleware/error.middleware');
const { getIO } = require('../socket');

const createGroup = async (req, res, next) => {
  try {
    const { name, description, memberIds = [] } = req.body;
    const ownerId = req.user.id;

    // Verify all members are friends
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [
          { userAId: ownerId, userBId: { in: memberIds } },
          { userBId: ownerId, userAId: { in: memberIds } },
        ],
      },
    });
    const friendIds = friendships.map(f => f.userAId === ownerId ? f.userBId : f.userAId);
    const validMembers = memberIds.filter(id => friendIds.includes(id));

    const group = await prisma.group.create({
      data: {
        name,
        description,
        ownerId,
        members: {
          create: [
            { userId: ownerId, role: 'OWNER' },
            ...validMembers.map(id => ({ userId: id, role: 'MEMBER' })),
          ],
        },
      },
      include: {
        members: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          },
        },
      },
    });

    // Notify members via socket
    const io = getIO();
    validMembers.forEach(memberId => {
      io.to(`user:${memberId}`).emit('group:added', group);
    });

    res.status(201).json(group);
  } catch (err) {
    next(err);
  }
};

const getMyGroups = async (req, res, next) => {
  try {
    const groups = await prisma.group.findMany({
      where: {
        members: { some: { userId: req.user.id } },
      },
      include: {
        members: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatarUrl: true, isOnline: true } },
          },
        },
        posts: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            author: { select: { id: true, displayName: true, avatarUrl: true } },
          },
        },
        _count: { select: { messages: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json(groups);
  } catch (err) {
    next(err);
  }
};

const getGroup = async (req, res, next) => {
  try {
    const { groupId } = req.params;

    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: req.user.id } },
    });
    if (!membership) return next(createError('Not a member of this group', 403));

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: {
        members: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatarUrl: true, isOnline: true, lastSeen: true } },
          },
        },
      },
    });

    res.json(group);
  } catch (err) {
    next(err);
  }
};

const addMember = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const { userId } = req.body;

    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: req.user.id } },
    });
    if (!membership || !['OWNER', 'ADMIN'].includes(membership.role)) {
      return next(createError('Unauthorized', 403));
    }

    const newMember = await prisma.groupMember.create({
      data: { groupId, userId, role: 'MEMBER' },
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    const io = getIO();
    io.to(`group:${groupId}`).emit('group:member_added', newMember);
    io.to(`user:${userId}`).emit('group:added', { id: groupId });

    res.status(201).json(newMember);
  } catch (err) {
    next(err);
  }
};

const leaveGroup = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!membership) return next(createError('Not a member', 404));

    if (membership.role === 'OWNER') {
      // Transfer ownership or delete group
      const nextAdmin = await prisma.groupMember.findFirst({
        where: { groupId, userId: { not: userId }, role: 'ADMIN' },
      });
      const nextMember = await prisma.groupMember.findFirst({
        where: { groupId, userId: { not: userId } },
      });

      if (nextAdmin || nextMember) {
        const successor = nextAdmin || nextMember;
        await prisma.$transaction([
          prisma.groupMember.update({
            where: { groupId_userId: { groupId, userId: successor.userId } },
            data: { role: 'OWNER' },
          }),
          prisma.group.update({ where: { id: groupId }, data: { ownerId: successor.userId } }),
          prisma.groupMember.delete({ where: { groupId_userId: { groupId, userId } } }),
        ]);
      } else {
        // Last member — delete group
        await prisma.group.delete({ where: { id: groupId } });
        return res.json({ message: 'Group deleted' });
      }
    } else {
      await prisma.groupMember.delete({ where: { groupId_userId: { groupId, userId } } });
    }

    const io = getIO();
    io.to(`group:${groupId}`).emit('group:member_left', { userId, groupId });

    res.json({ message: 'Left group' });
  } catch (err) {
    next(err);
  }
};

module.exports = { createGroup, getMyGroups, getGroup, addMember, leaveGroup };
