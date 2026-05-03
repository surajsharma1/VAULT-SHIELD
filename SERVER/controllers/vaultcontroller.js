const Password = require('../models/password');
const { encrypt, decrypt } = require('../utils/encrypt');
const https = require('https');
const crypto = require('crypto');

// Add Password
const addPassword = async (req, res) => {
  try {
    const { siteName, siteUrl, username, password, notes } = req.body;

    if (!siteName || !username || !password) {
      return res.status(400).json({ message: 'Site name, username and password are required' });
    }

    const encryptedPassword = encrypt(password);

    const newPassword = await Password.create({
      user: req.user._id,
      siteName,
      siteUrl,
      username,
      encryptedPassword,
      notes,
    });

    res.status(201).json({
      _id: newPassword._id,
      siteName: newPassword.siteName,
      siteUrl: newPassword.siteUrl,
      username: newPassword.username,
      notes: newPassword.notes,
      createdAt: newPassword.createdAt,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get All Passwords
const getPasswords = async (req, res) => {
  try {
    const passwords = await Password.find({ user: req.user._id }).sort({ createdAt: -1 });

    const decrypted = passwords.map((p) => ({
      _id: p._id,
      siteName: p.siteName,
      siteUrl: p.siteUrl,
      username: p.username,
      password: decrypt(p.encryptedPassword),
      notes: p.notes,
      createdAt: p.createdAt,
    }));

    res.json(decrypted);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update Password
const updatePassword = async (req, res) => {
  try {
    const passwordEntry = await Password.findById(req.params.id);

    if (!passwordEntry) return res.status(404).json({ message: 'Entry not found' });
    if (passwordEntry.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const { siteName, siteUrl, username, password, notes } = req.body;
    passwordEntry.siteName = siteName || passwordEntry.siteName;
    passwordEntry.siteUrl = siteUrl ?? passwordEntry.siteUrl;
    passwordEntry.username = username || passwordEntry.username;
    if (password) passwordEntry.encryptedPassword = encrypt(password);
    passwordEntry.notes = notes ?? passwordEntry.notes;

    await passwordEntry.save();

    res.json({
      _id: passwordEntry._id,
      siteName: passwordEntry.siteName,
      siteUrl: passwordEntry.siteUrl,
      username: passwordEntry.username,
      password: decrypt(passwordEntry.encryptedPassword),
      notes: passwordEntry.notes,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete Password
const deletePassword = async (req, res) => {
  try {
    const passwordEntry = await Password.findById(req.params.id);

    if (!passwordEntry) return res.status(404).json({ message: 'Entry not found' });
    if (passwordEntry.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await passwordEntry.deleteOne();
    res.json({ message: 'Entry deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Check Breach via HaveIBeenPwned (k-anonymity)
const checkBreach = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) return res.status(400).json({ message: 'Password required' });

    const sha1 = crypto.createHash('sha1').update(password).digest('hex').toUpperCase();
    const prefix = sha1.slice(0, 5);
    const suffix = sha1.slice(5);

    const data = await new Promise((resolve, reject) => {
      https.get(`https://api.pwnedpasswords.com/range/${prefix}`, (response) => {
        let body = '';
        response.on('data', (chunk) => (body += chunk));
        response.on('end', () => resolve(body));
      }).on('error', reject);
    });

    const lines = data.split('\n');
    const match = lines.find((line) => line.startsWith(suffix));
    const count = match ? parseInt(match.split(':')[1]) : 0;

    res.json({ breached: count > 0, count });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { addPassword, getPasswords, updatePassword, deletePassword, checkBreach };
