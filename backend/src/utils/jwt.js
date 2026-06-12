const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const prisma = require('../config/prisma');

const generateAccessToken = (userId) =>
  jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  });

const generateRefreshToken = async (userId) => {
  const token = uuidv4();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  await prisma.refreshToken.create({ data: { token, userId, expiresAt } });
  return token;
};

const verifyAccessToken = (token) =>
  jwt.verify(token, process.env.JWT_SECRET);

const rotateRefreshToken = async (oldToken) => {
  const stored = await prisma.refreshToken.findUnique({ where: { token: oldToken } });

  if (!stored || stored.expiresAt < new Date()) {
    if (stored) await prisma.refreshToken.delete({ where: { token: oldToken } });
    return null;
  }

  await prisma.refreshToken.delete({ where: { token: oldToken } });

  const newRefreshToken = await generateRefreshToken(stored.userId);
  const newAccessToken  = generateAccessToken(stored.userId);

  return { accessToken: newAccessToken, refreshToken: newRefreshToken, userId: stored.userId };
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  rotateRefreshToken,
};
