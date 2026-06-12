const router = require('express').Router();
const { createGroup, getMyGroups, getGroup, addMember, leaveGroup } = require('../controllers/group.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.use(authenticate);

router.post('/',                    createGroup);
router.get('/',                     getMyGroups);
router.get('/:groupId',             getGroup);
router.post('/:groupId/members',    addMember);
router.delete('/:groupId/leave',    leaveGroup);

module.exports = router;
