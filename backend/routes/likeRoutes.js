const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { likePost, unlikePost } = require('../controllers/likeController');

const router = express.Router();

// POST like a post (protected)
router.post('/posts/:id/like', protect, likePost);

// DELETE unlike a post (protected)
router.delete('/posts/:id/like', protect, unlikePost);

module.exports = router;
