const jwt = require('jsonwebtoken');
const Follow = require('../models/Follow');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/response');

/**
 * @desc    Follow a user
 * @route   POST /api/users/:id/follow
 * @access  Private
 */
const followUser = async (req, res) => {
  const followTargetId = req.params.id;
  const followerId = req.user._id;

  try {
    // 1. Prevent self-following
    if (followTargetId === followerId.toString()) {
      return sendError(res, 'You cannot follow yourself', 400);
    }

    // 2. Verify target user exists
    const targetUser = await User.findById(followTargetId);
    if (!targetUser) {
      return sendError(res, 'User to follow not found', 404);
    }

    // 3. Prevent duplicate follows
    const alreadyFollowing = await Follow.findOne({ follower: followerId, following: followTargetId });
    if (alreadyFollowing) {
      return sendError(res, 'You are already following this user', 400);
    }

    // 4. Create Follow record
    await Follow.create({
      follower: followerId,
      following: followTargetId
    });

    // 5. Update counts: Increment target's followers, increment follower's following
    const updatedFollower = await User.findByIdAndUpdate(followerId, { $inc: { followingCount: 1 } }, { new: true });
    const updatedTarget = await User.findByIdAndUpdate(followTargetId, { $inc: { followersCount: 1 } }, { new: true });

    return sendSuccess(res, `You followed ${targetUser.username}`, {
      followingCount: updatedFollower.followingCount,
      followersCount: updatedTarget.followersCount
    });
  } catch (error) {
    console.error(`Follow User Error: ${error.message}`);
    return sendError(res, 'Server error following user', 500);
  }
};

/**
 * @desc    Unfollow a user
 * @route   DELETE /api/users/:id/follow
 * @access  Private
 */
const unfollowUser = async (req, res) => {
  const followTargetId = req.params.id;
  const followerId = req.user._id;

  try {
    // 1. Verify target user exists
    const targetUser = await User.findById(followTargetId);
    if (!targetUser) {
      return sendError(res, 'User to unfollow not found', 404);
    }

    // 2. Check if follow relationship exists
    const followRecord = await Follow.findOne({ follower: followerId, following: followTargetId });
    if (!followRecord) {
      return sendError(res, 'You are not following this user', 400);
    }

    // 3. Delete Follow record
    await Follow.deleteOne({ _id: followRecord._id });

    // 4. Update counts: Decrement target's followers, decrement follower's following
    // Clamp to minimum 0 to prevent negative values in case of database inconsistencies
    const updatedFollower = await User.findByIdAndUpdate(
      followerId,
      { $inc: { followingCount: -1 } },
      { new: true }
    );
    const updatedTarget = await User.findByIdAndUpdate(
      followTargetId,
      { $inc: { followersCount: -1 } },
      { new: true }
    );

    return sendSuccess(res, `You unfollowed ${targetUser.username}`, {
      followingCount: updatedFollower.followingCount,
      followersCount: updatedTarget.followersCount
    });
  } catch (error) {
    console.error(`Unfollow User Error: ${error.message}`);
    return sendError(res, 'Server error unfollowing user', 500);
  }
};

/**
 * @desc    Get followers of a user
 * @route   GET /api/users/:id/followers
 * @access  Public
 */
const getFollowers = async (req, res) => {
  const { id } = req.params;
  try {
    const followersRecords = await Follow.find({ following: id }).populate('follower', 'name username profileImage _id');
    const users = followersRecords.map(record => record.follower).filter(u => u != null);
    
    let followingIds = new Set();
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const viewerFollows = await Follow.find({ follower: decoded.id });
        viewerFollows.forEach(f => followingIds.add(f.following.toString()));
      } catch (tokenErr) {}
    }

    const formattedUsers = users.map(u => ({
      ...u.toObject(),
      isFollowing: followingIds.has(u._id.toString())
    }));

    return sendSuccess(res, 'Followers retrieved', formattedUsers);
  } catch (error) {
    console.error(`Get Followers Error: ${error.message}`);
    return sendError(res, 'Server error fetching followers', 500);
  }
};

/**
 * @desc    Get users that this user is following
 * @route   GET /api/users/:id/following
 * @access  Public
 */
const getFollowing = async (req, res) => {
  const { id } = req.params;
  try {
    const followingRecords = await Follow.find({ follower: id }).populate('following', 'name username profileImage _id');
    const users = followingRecords.map(record => record.following).filter(u => u != null);
    
    let followingIds = new Set();
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const viewerFollows = await Follow.find({ follower: decoded.id });
        viewerFollows.forEach(f => followingIds.add(f.following.toString()));
      } catch (tokenErr) {}
    }

    const formattedUsers = users.map(u => ({
      ...u.toObject(),
      isFollowing: followingIds.has(u._id.toString())
    }));

    return sendSuccess(res, 'Following retrieved', formattedUsers);
  } catch (error) {
    console.error(`Get Following Error: ${error.message}`);
    return sendError(res, 'Server error fetching following', 500);
  }
};

module.exports = {
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing
};
