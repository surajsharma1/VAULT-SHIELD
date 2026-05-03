const express = require('express');
const multer = require('multer');
const router = express.Router();
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { 
    fileSize: 100 * 1024 * 1024 // 100MB limit
  }
});
const { protect } = require('../middleware/authMiddleware');
const {
  scanUrl,
  checkPasswordStrength,
  ipLookup,
  whoisLookup,
  dnsLookup,
  portScan,
  sslChecker,
  headerAnalyzer,
  fileHashChecker
} = require('../controllers/securityController');

router.post('/scan-url', protect, scanUrl);
router.post('/password-strength', protect, checkPasswordStrength);
router.post('/ip-lookup', protect, ipLookup);
router.post('/whois', protect, whoisLookup);
router.post('/dns-lookup', protect, dnsLookup);
router.post('/port-scan', protect, portScan);
router.post('/ssl-check', protect, sslChecker);
router.post('/header-analysis', protect, headerAnalyzer);
router.post('/file-hash', protect, upload.single('file'), fileHashChecker);

module.exports = router;
