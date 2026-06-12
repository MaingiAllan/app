const router = require('express').Router();
const {
  sendRequest, respondToRequest, getFriends,
  getPendingRequests, removeFriend, searchUsers,
} = require('../controllers/friend.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/search',              searchUsers);
router.get('/',                    getFriends);
router.get('/requests/pending',    getPendingRequests);
router.post('/requests',           sendRequest);
router.patch('/requests/:requestId', respondToRequest);
router.delete('/:friendId',        removeFriend);

module.exports = router;
