const router = require('express').Router();
const {
  register, login, refresh, logout, getMe,
  registerValidators, loginValidators,
} = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.post('/register', registerValidators, register);
router.post('/login',    loginValidators,    login);
router.post('/refresh',                      refresh);
router.post('/logout',   authenticate,       logout);
router.get('/me',        authenticate,       getMe);

module.exports = router;
