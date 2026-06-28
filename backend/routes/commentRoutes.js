const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const {
  getCommentsByPostId,
  createComment,
  deleteComment
} = require('../controllers/commentController');

const router = express.Router();

// GET all comments for a specific post
router.get('/posts/:postId/comments', getCommentsByPostId);

// POST a new comment on a specific post (protected)
router.post('/posts/:postId/comments', protect, [
  body('comment')
    .notEmpty().withMessage('Comment text cannot be empty')
    .trim()
], createComment);

// DELETE a specific comment (protected, user can only delete their own comments)
router.delete('/comments/:id', protect, deleteComment);

module.exports = router;
