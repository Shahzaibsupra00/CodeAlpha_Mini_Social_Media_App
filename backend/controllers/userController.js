const jwt = require('jsonwebtoken');
const Follow = require('../models/Follow');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/response');

/**
 * @desc    Get all users (with optional search filter)
 * @route   GET /api/users
 * @access  Public
 */
const getUsers = async (req, res) => {
  const { search } = req.query;
  try {
    let query = {};
    if (search) {
      query = {
        $or: [
          { username: { $regex: search, $options: 'i' } },
          { name: { $regex: search, $options: 'i' } }
        ]
      };
    }

    const users = await User.find(query).select('-password').sort({ createdAt: -1 });

    let followingIds = new Set();
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const followRecords = await Follow.find({ follower: decoded.id });
        followRecords.forEach(f => followingIds.add(f.following.toString()));
      } catch (tokenErr) {
        // ignore
      }
    }

    const usersWithFollowStatus = users.map(user => {
      return {
        ...user.toObject(),
        isFollowing: followingIds.has(user._id.toString())
      };
    });

    return sendSuccess(res, 'Users retrieved successfully', usersWithFollowStatus);
  } catch (error) {
    console.error(`Get Users Error: ${error.message}`);
    return sendError(res, 'Server error fetching users', 500);
  }
};

/**
 * @desc    Get user profile by ID
 * @route   GET /api/users/:id
 * @access  Public
 */
const getUserById = async (req, res) => {
  const { id } = req.params;
  try {
    const user = await User.findById(id).select('-password');
    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    // Check if the current viewer is following this user
    let isFollowing = false;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const followRecord = await Follow.findOne({ follower: decoded.id, following: id });
        if (followRecord) {
          isFollowing = true;
        }
      } catch (tokenErr) {
        // Token verification failed or expired: ignore and treat as anonymous visitor
      }
    }

    // Recalculate true counts from Follow records to ensure they are always 100% accurate
    const followersCount = await require('../models/Follow').countDocuments({ following: id });
    const followingCount = await require('../models/Follow').countDocuments({ follower: id });

    // Convert to plain object and attach follow status and accurate counts
    const profileData = {
      ...user.toObject(),
      isFollowing,
      followersCount,
      followingCount
    };

    return sendSuccess(res, 'User profile retrieved successfully', profileData);
  } catch (error) {
    console.error(`Get User By ID Error: ${error.message}`);
    return sendError(res, 'Server error fetching user profile', 500);
  }
};

/**
 * @desc    Update user profile
 * @route   PUT /api/users/:id
 * @access  Private
 */
const updateUser = async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 'Validation failed', 400, errors.array());
  }

  const { id } = req.params;
  const { name, bio } = req.body;
  const profileImage = req.file ? '/uploads/profile-pictures/' + req.file.filename : undefined;

  try {
    // Check authorization: user can only update their own profile
    if (req.user._id.toString() !== id) {
      return sendError(res, 'Not authorized to edit this profile', 403);
    }

    // Build update object with only provided fields
    const updateFields = {};
    if (name) updateFields.name = name;
    if (bio !== undefined) updateFields.bio = bio;
    if (profileImage) updateFields.profileImage = profileImage;

    const updatedUser = await User.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return sendError(res, 'User not found', 404);
    }
    
    // Return updated user (excluding password)
    const userResponse = {
      id: updatedUser._id,
      name: updatedUser.name,
      username: updatedUser.username,
      email: updatedUser.email,
      bio: updatedUser.bio,
      profileImage: updatedUser.profileImage,
      followersCount: updatedUser.followersCount,
      followingCount: updatedUser.followingCount,
      createdAt: updatedUser.createdAt
    };

    return sendSuccess(res, 'Profile updated successfully', userResponse);
  } catch (error) {
    console.error(`Update User Error: ${error.message}`);
    return sendError(res, 'Server error updating profile', 500);
  }
};

module.exports = {
  getUsers,
  getUserById,
  updateUser
};
