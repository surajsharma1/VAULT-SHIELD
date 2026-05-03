const mongoose = require('mongoose');

const passwordSchema = mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
  },
  siteName: {
    type: String,
    required: true,
  },
  siteUrl: {
    type: String,
    default: '',
  },
  username: {
    type: String,
    required: true,
  },
  encryptedPassword: {
    type: String,
    required: true,
  },
  notes: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Password', passwordSchema);
