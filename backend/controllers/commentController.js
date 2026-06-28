const { validationResult } = require('express-validator');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const { sendSuccess, sendError } = require('../utils/response');

/**
 * @desc    Get comments for a specific post
 * @route   GET /api/posts/:postId/comments
 * @access  Public
 */
const getCommentsByPostId = async (req, res) => {
  const { postId } = req.params;
  try {
    // Check if post exists
    const postExists = await Post.findById(postId);
    if (!postExists) {
      return sendError(res, 'Post not found', 404);
    }

    const comments = await Comment.find({ post: postId })
      .populate('user', 'name username profileImage')
      .sort({ createdAt: 1 }); // Oldest first (chronological order)

    return sendSuccess(res, 'Comments retrieved successfully', comments);
  } catch (error) {
    console.error(`Get Comments Error: ${error.message}`);
    return sendError(res, 'Server error fetching comments', 500);
  }
};

/**
 * @desc    Create a comment on a post
 * @route   POST /api/posts/:postId/comments
 * @access  Private
 */
const createComment = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 'Validation failed', 400, errors.array());
  }

  const { postId } = req.params;
  const { comment } = req.body;

  try {
    const post = await Post.findById(postId);
    if (!post) {
      return sendError(res, 'Post not found', 404);
    }

    // Create comment
    const newComment = await Comment.create({
      user: req.user._id,
      post: postId,
      comment
    });

    // Add comment to post's comment references list
    post.comments.push(newComment._id);
    await post.save();

    // Populate user info for frontend response
    const populatedComment = await Comment.findById(newComment._id)
      .populate('user', 'name username profileImage');

    return sendSuccess(res, 'Comment posted successfully', populatedComment, 201);
  } catch (error) {
    console.error(`Create Comment Error: ${error.message}`);
    return sendError(res, 'Server error creating comment', 500);
  }
};

/**
 * @desc    Delete a comment
 * @route   DELETE /api/comments/:id
 * @access  Private
 */
const deleteComment = async (req, res) => {
  const { id } = req.params;
  try {
    const comment = await Comment.findById(id);
    if (!comment) {
      return sendError(res, 'Comment not found', 404);
    }

    // Verify ownership: only comment author can delete it
    if (comment.user.toString() !== req.user._id.toString()) {
      return sendError(res, 'Not authorized to delete this comment', 403);
    }

    // Remove comment ID from the Post comments array
    await Post.findByIdAndUpdate(comment.post, {
      $pull: { comments: id }
    });

    // Delete comment document
    await Comment.deleteOne({ _id: id });

    return sendSuccess(res, 'Comment deleted successfully');
  } catch (error) {
    console.error(`Delete Comment Error: ${error.message}`);
    return sendError(res, 'Server error deleting comment', 500);
  }
};

module.exports = {
  getCommentsByPostId,
  createComment,
  deleteComment
};
