const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/response');

/**
 * Helper function to generate JWT
 * @param {string} userId - Database ID of the user.
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: '30d' // Token valid for 30 days
  });
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 'Validation failed', 400, errors.array());
  }

  const { name, username, email, password, bio } = req.body;
  const profileImage = req.file ? '/uploads/profile-pictures/' + req.file.filename : '';

  try {
    // Check if user already exists (by email or username)
    const emailExists = await User.findOne({ email: email.toLowerCase() });
    if (emailExists) {
      return sendError(res, 'Email already registered', 400);
    }

    const usernameExists = await User.findOne({ username: username.toLowerCase() });
    if (usernameExists) {
      return sendError(res, 'Username already taken', 400);
    }

    // Create user (password will be hashed via Mongoose pre-save hook)
    const user = await User.create({
      name,
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      password,
      bio: bio || '',
      profileImage: profileImage || ''
    });

    if (user) {
      const token = generateToken(user._id);
      return sendSuccess(res, 'User registered successfully', {
        token,
        user: {
          id: user._id,
          name: user.name,
          username: user.username,
          email: user.email,
          bio: user.bio,
          profileImage: user.profileImage,
          followersCount: user.followersCount,
          followingCount: user.followingCount,
          createdAt: user.createdAt
        }
      }, 201);
    } else {
      return sendError(res, 'Invalid user data provided', 400);
    }
  } catch (error) {
    console.error(`Register Error: ${error.message}`);
    return sendError(res, 'Server error during registration', 500);
  }
};

/**
 * @desc    Authenticate user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 'Validation failed', 400, errors.array());
  }

  const { loginIdentifier, password } = req.body; // Can be email or username

  try {
    // Find user by email OR username
    const user = await User.findOne({
      $or: [
        { email: loginIdentifier.toLowerCase() },
        { username: loginIdentifier.toLowerCase() }
      ]
    });

    if (!user) {
      return sendError(res, 'Invalid credentials', 401);
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return sendError(res, 'Invalid credentials', 401);
    }

    const token = generateToken(user._id);
    return sendSuccess(res, 'Login successful', {
      token,
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        bio: user.bio,
        profileImage: user.profileImage,
        followersCount: user.followersCount,
        followingCount: user.followingCount,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error(`Login Error: ${error.message}`);
    return sendError(res, 'Server error during login', 500);
  }
};

/**
 * @desc    Logout user / clear session
 * @route   POST /api/auth/logout
 * @access  Public (stateless JWT doesn't strictly need auth check to clear client storage)
 */
const logout = async (req, res) => {
  try {
    return sendSuccess(res, 'Logout successful. Client should discard authentication token.');
  } catch (error) {
    console.error(`Logout Error: ${error.message}`);
    return sendError(res, 'Server error during logout', 500);
  }
};

module.exports = {
  register,
  login,
  logout
};
