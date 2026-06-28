const Like = require('../models/Like');
const Post = require('../models/Post');
const { sendSuccess, sendError } = require('../utils/response');

/**
 * @desc    Like a post
 * @route   POST /api/posts/:id/like
 * @access  Private
 */
const likePost = async (req, res) => {
  const postId = req.params.id;
  const userId = req.user._id;

  try {
    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      return sendError(res, 'Post not found', 404);
    }

    // Check if already liked (duplicate check)
    const alreadyLiked = await Like.findOne({ user: userId, post: postId });
    if (alreadyLiked) {
      return sendError(res, 'You already liked this post', 400);
    }

    // Create Like document
    await Like.create({
      user: userId,
      post: postId
    });

    // Add user ID to Post's likes array
    if (!post.likes.includes(userId)) {
      post.likes.push(userId);
      await post.save();
    }

    return sendSuccess(res, 'Post liked successfully', { likesCount: post.likes.length });
  } catch (error) {
    console.error(`Like Post Error: ${error.message}`);
    return sendError(res, 'Server error liking post', 500);
  }
};

/**
 * @desc    Unlike a post
 * @route   DELETE /api/posts/:id/like
 * @access  Private
 */
const unlikePost = async (req, res) => {
  const postId = req.params.id;
  const userId = req.user._id;

  try {
    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      return sendError(res, 'Post not found', 404);
    }

    // Check if like exists
    const like = await Like.findOne({ user: userId, post: postId });
    if (!like) {
      return sendError(res, 'You have not liked this post yet', 400);
    }

    // Delete Like document
    await Like.deleteOne({ _id: like._id });

    // Remove user ID from Post's likes array
    post.likes = post.likes.filter(id => id.toString() !== userId.toString());
    await post.save();

    return sendSuccess(res, 'Post unliked successfully', { likesCount: post.likes.length });
  } catch (error) {
    console.error(`Unlike Post Error: ${error.message}`);
    return sendError(res, 'Server error unliking post', 500);
  }
};

module.exports = {
  likePost,
  unlikePost
};
