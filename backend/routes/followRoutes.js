const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { followUser, unfollowUser, getFollowers, getFollowing } = require('../controllers/followController');

const router = express.Router();

// POST follow a user (protected)
router.post('/users/:id/follow', protect, followUser);

// DELETE unfollow a user (protected)
router.delete('/users/:id/follow', protect, unfollowUser);

// GET followers of a user
router.get('/users/:id/followers', getFollowers);

// GET following of a user
router.get('/users/:id/following', getFollowing);

module.exports = router;
