const router = require('express').Router();
const { authenticate } = require('../middleware/auth.middleware');

router.use(authenticate);
// Messages — built in Phase 2
router.get('/', (req, res) => res.json({ message: 'Messages endpoint — coming in phase 2' }));

module.exports = router;
