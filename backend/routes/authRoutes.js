const express = require('express');
const { body } = require('express-validator');
const { register, login, logout } = require('../controllers/authController');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

// Route for user registration
router.post('/register', upload.single('profileImage'), [
  body('name')
    .notEmpty().withMessage('Name is required')
    .trim(),
  body('username')
    .notEmpty().withMessage('Username is required')
    .isLength({ min: 3 }).withMessage('Username must be at least 3 characters')
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain alphanumeric characters and underscores')
    .trim(),
  body('email')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
], register);

// Route for user login
router.post('/login', [
  body('loginIdentifier')
    .notEmpty().withMessage('Username or Email is required')
    .trim(),
  body('password')
    .notEmpty().withMessage('Password is required')
], login);

// Route for user logout
router.post('/logout', logout);

module.exports = router;
