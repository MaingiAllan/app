const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const prisma = require('../config/prisma');
const {
  generateAccessToken,
  generateRefreshToken,
  rotateRefreshToken,
} = require('../utils/jwt');

// ─── Validators ───────────────────────────────────────
const registerValidators = [
  body('username')
    .trim().isLength({ min: 3, max: 30 })
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username must be 3-30 chars, letters/numbers/underscores only'),
  body('displayName').trim().isLength({ min: 1, max: 50 }),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('email').optional().isEmail().normalizeEmail(),
  body('phone').optional().isMobilePhone(),
];

const loginValidators = [
  body('identifier').trim().notEmpty().withMessage('Email, phone, or username required'),
  body('password').notEmpty(),
];

// ─── Handlers ────────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { username, displayName, password, email, phone } = req.body;

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: { username, displayName, passwordHash, email, phone },
      select: {
        id: true, username: true, displayName: true,
        email: true, phone: true, avatarUrl: true, createdAt: true,
      },
    });

    const accessToken  = generateAccessToken(user.id);
    const refreshToken = await generateRefreshToken(user.id);

    res.status(201).json({ user, accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { identifier, password } = req.body;

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier },
          { phone: identifier },
          { username: identifier },
        ],
      },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const accessToken  = generateAccessToken(user.id);
    const refreshToken = await generateRefreshToken(user.id);

    // Update online status
    await prisma.user.update({
      where: { id: user.id },
      data: { isOnline: true },
    });

    const { passwordHash, ...safeUser } = user;
    res.json({ user: safeUser, accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ error: 'Refresh token required' });

    const result = await rotateRefreshToken(refreshToken);
    if (!result) return res.status(401).json({ error: 'Invalid or expired refresh token' });

    res.json(result);
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
    }

    await prisma.user.update({
      where: { id: req.user.id },
      data: { isOnline: false, lastSeen: new Date() },
    });

    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true, username: true, displayName: true,
        email: true, phone: true, avatarUrl: true,
        bio: true, isOnline: true, createdAt: true,
        _count: {
          select: { friendsA: true, friendsB: true, posts: true },
        },
      },
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, refresh, logout, getMe, registerValidators, loginValidators };
