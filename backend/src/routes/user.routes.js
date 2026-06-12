const router = require('express').Router();
const prisma = require('../config/prisma');
const { authenticate } = require('../middleware/auth.middleware');
const { upload } = require('../config/cloudinary');

router.use(authenticate);

router.get('/:username', async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { username: req.params.username },
      select: {
        id: true, username: true, displayName: true,
        avatarUrl: true, bio: true, isOnline: true, lastSeen: true,
        _count: { select: { friendsA: true, posts: true } },
      },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) { next(err); }
});

router.patch('/profile', upload.single('avatar'), async (req, res, next) => {
  try {
    const { displayName, bio } = req.body;
    const data = {};
    if (displayName) data.displayName = displayName;
    if (bio !== undefined) data.bio = bio;
    if (req.file) data.avatarUrl = req.file.path;

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: { id: true, username: true, displayName: true, avatarUrl: true, bio: true },
    });
    res.json(user);
  } catch (err) { next(err); }
});

router.patch('/fcm-token', async (req, res, next) => {
  try {
    const { fcmToken } = req.body;
    await prisma.user.update({ where: { id: req.user.id }, data: { fcmToken } });
    res.json({ message: 'FCM token updated' });
  } catch (err) { next(err); }
});

module.exports = router;
