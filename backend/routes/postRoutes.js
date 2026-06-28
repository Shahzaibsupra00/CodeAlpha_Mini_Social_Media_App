const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost
} = require('../controllers/postController');

const router = express.Router();

// Get feed posts (all posts or optionally filtered by user)
router.get('/', getPosts);

// Get post details by ID
router.get('/:id', getPostById);

// Create a new post (protected)
router.post('/', protect, [
  body('caption')
    .optional()
    .trim(),
  body('image')
    .optional()
    .trim()
], createPost);

// Edit an existing post (protected, user can only edit their own posts)
router.put('/:id', protect, [
  body('caption')
    .optional()
    .trim(),
  body('image')
    .optional()
    .trim()
], updatePost);

// Delete an existing post (protected, user can only delete their own posts)
router.delete('/:id', protect, deletePost);

module.exports = router;
