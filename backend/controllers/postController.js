const { validationResult } = require('express-validator');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const { sendSuccess, sendError } = require('../utils/response');

/**
 * @desc    Create a new post
 * @route   POST /api/posts
 * @access  Private
 */
const createPost = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 'Validation failed', 400, errors.array());
  }

  const { caption, image } = req.body;

  try {
    const post = await Post.create({
      user: req.user._id,
      caption: caption || '',
      image: image || ''
    });

    // Populate user info for immediate frontend update
    const populatedPost = await Post.findById(post._id).populate('user', 'name username profileImage');

    return sendSuccess(res, 'Post created successfully', populatedPost, 201);
  } catch (error) {
    console.error(`Create Post Error: ${error.message}`);
    return sendError(res, 'Server error creating post', 500);
  }
};

/**
 * @desc    Get all posts (feed)
 * @route   GET /api/posts
 * @access  Public
 */
const getPosts = async (req, res) => {
  const { userId } = req.query; // Optional filter to get posts by specific user
  try {
    let query = {};
    if (userId) {
      query = { user: userId };
    }

    const posts = await Post.find(query)
      .populate('user', 'name username profileImage')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 'Posts retrieved successfully', posts);
  } catch (error) {
    console.error(`Get Posts Error: ${error.message}`);
    return sendError(res, 'Server error fetching posts', 500);
  }
};

/**
 * @desc    Get single post by ID
 * @route   GET /api/posts/:id
 * @access  Public
 */
const getPostById = async (req, res) => {
  const { id } = req.params;
  try {
    const post = await Post.findById(id).populate('user', 'name username profileImage');
    if (!post) {
      return sendError(res, 'Post not found', 404);
    }
    return sendSuccess(res, 'Post retrieved successfully', post);
  } catch (error) {
    console.error(`Get Post By ID Error: ${error.message}`);
    return sendError(res, 'Server error fetching post details', 500);
  }
};

/**
 * @desc    Update a post
 * @route   PUT /api/posts/:id
 * @access  Private
 */
const updatePost = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 'Validation failed', 400, errors.array());
  }

  const { id } = req.params;
  const { caption, image } = req.body;

  try {
    const post = await Post.findById(id);
    if (!post) {
      return sendError(res, 'Post not found', 404);
    }

    // Verify ownership
    if (post.user.toString() !== req.user._id.toString()) {
      return sendError(res, 'Not authorized to edit this post', 403);
    }

    if (caption !== undefined) post.caption = caption;
    if (image !== undefined) post.image = image;

    const updatedPost = await post.save();
    const populatedPost = await Post.findById(updatedPost._id).populate('user', 'name username profileImage');

    return sendSuccess(res, 'Post updated successfully', populatedPost);
  } catch (error) {
    console.error(`Update Post Error: ${error.message}`);
    return sendError(res, 'Server error updating post', 500);
  }
};

/**
 * @desc    Delete a post
 * @route   DELETE /api/posts/:id
 * @access  Private
 */
const deletePost = async (req, res) => {
  const { id } = req.params;
  try {
    const post = await Post.findById(id);
    if (!post) {
      return sendError(res, 'Post not found', 404);
    }

    // Verify ownership
    if (post.user.toString() !== req.user._id.toString()) {
      return sendError(res, 'Not authorized to delete this post', 403);
    }

    // Use deleteOne instead of remove (Mongoose v8)
    await Post.deleteOne({ _id: id });

    // Cascade delete: delete associated comments and likes
    await Comment.deleteMany({ post: id });
    await Like.deleteMany({ post: id });

    return sendSuccess(res, 'Post and associated interactions deleted successfully');
  } catch (error) {
    console.error(`Delete Post Error: ${error.message}`);
    return sendError(res, 'Server error deleting post', 500);
  }
};

module.exports = {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost
};
