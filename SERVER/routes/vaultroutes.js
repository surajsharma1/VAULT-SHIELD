const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  addPassword,
  getPasswords,
  updatePassword,
  deletePassword,
  checkBreach,
} = require('../controllers/vaultcontroller');

// IMPORTANT: /breach-check must be defined BEFORE /:id
// Otherwise Express matches "breach-check" as the :id parameter
router.post('/breach-check', protect, checkBreach);

router.route('/').get(protect, getPasswords).post(protect, addPassword);
router.route('/:id').put(protect, updatePassword).delete(protect, deletePassword);

module.exports = router;
