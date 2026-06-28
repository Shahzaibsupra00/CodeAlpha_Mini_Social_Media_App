const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const { getUsers, getUserById, updateUser } = require('../controllers/userController');

const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

// Get all users (or filter/search)
router.get('/', getUsers);

// Get user profile by ID
router.get('/:id', getUserById);

// Update user profile (protected, requires auth)
router.put('/:id', protect, upload.single('profileImage'), [
  body('name')
    .optional()
    .notEmpty().withMessage('Name cannot be empty')
    .trim(),
  body('bio')
    .optional()
    .trim()
], updateUser);

module.exports = router;
