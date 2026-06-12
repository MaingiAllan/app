const router = require('express').Router();
const { authenticate } = require('../middleware/auth.middleware');

router.use(authenticate);
// Posts (media sharing) — built in Phase 2
router.get('/', (req, res) => res.json({ message: 'Posts endpoint — coming in phase 2' }));

module.exports = router;
