const { URL } = require('url');
const dns = require('dns').promises;
const whois = require('whois-json');
const geoip = require('geoip-lite');
const validator = require('validator');
const crypto = require('crypto');
const axios = require('axios');
const portscanner = require('portscanner');
const tls = require('tls');
const net = require('net');
const https = require('https');

// ── Phishing / URL Scanner ──────────────────────────────────────────────────
exports.scanUrl = async (req, res) => {
  try {
    const { url } = req.body;

    if (!url || !validator.isURL(url)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid URL' });
    }

    const parsed = new URL(url);
    const hostname = parsed.hostname.toLowerCase();

    let findings = [];
    let riskScore = 0;
    let ipAddress = null;
    let geoData = null;

    const addFinding = (label, severity, score) => {
      findings.push({ label, severity });
      riskScore += score;
    };

    if (parsed.protocol !== 'https:') addFinding('Website is not using HTTPS', 'high', 3);
    if (/\d+\.\d+\.\d+\.\d+/.test(hostname)) addFinding('Uses raw IP address instead of domain', 'high', 3);
    if (hostname.includes('@')) addFinding('Contains @ symbol in URL', 'high', 3);
    if ((hostname.match(/-/g) || []).length >= 2) addFinding('Too many hyphens in domain', 'medium', 2);
    if (/\.(xyz|tk|ml|cf|gq|top|click|buzz|zip)$/.test(hostname)) addFinding('Suspicious TLD detected', 'medium', 2);
    if (parsed.pathname.length > 100) addFinding('Unusually long URL path', 'low', 1);
    if ((url.match(/\./g) || []).length > 5) addFinding('Excessive subdomains detected', 'medium', 2);

    try {
      const dnsResult = await dns.lookup(hostname);
      ipAddress = dnsResult.address;
      geoData = geoip.lookup(ipAddress);
    } catch {
      addFinding('DNS lookup failed — domain may not exist', 'medium', 2);
    }

    try {
      const whoisData = await whois(hostname);
      if (whoisData.creationDate) {
        const created = new Date(whoisData.creationDate);
        const ageDays = Math.floor((Date.now() - created) / (1000 * 60 * 60 * 24));
        if (ageDays < 30) addFinding('Very new domain (less than 30 days old)', 'high', 3);
        else if (ageDays < 90) addFinding('Recently registered domain (less than 90 days old)', 'low', 1);
      }
    } catch {
      // WHOIS optional — continue without it
    }

    const level =
      riskScore >= 8 ? 'HIGH' :
      riskScore >= 4 ? 'MEDIUM' :
      riskScore >= 1 ? 'LOW' : 'SAFE';

    res.json({ success: true, url, hostname, findings, riskScore, level, ipAddress, geoData });
  } catch (error) {
    res.status(500).json({ success: false, message: 'URL scan failed' });
  }
};

// ── Password Strength ───────────────────────────────────────────────────────
exports.checkPasswordStrength = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) return res.status(400).json({ success: false, message: 'Password is required' });

    let score = 0;
    let feedback = [];

    if (password.length >= 8) score++; else feedback.push('Minimum 8 characters required');
    if (password.length >= 12) score++; else feedback.push('12+ characters is ideal');
    if (/[A-Z]/.test(password)) score++; else feedback.push('Add uppercase letters');
    if (/[a-z]/.test(password)) score++; else feedback.push('Add lowercase letters');
    if (/[0-9]/.test(password)) score++; else feedback.push('Add numbers');
    if (/[^A-Za-z0-9]/.test(password)) score++; else feedback.push('Add special characters (!@#...)');

    const commonPasswords = ['password', '123456', 'qwerty', 'abc123', 'letmein', 'monkey', 'dragon'];
    if (commonPasswords.includes(password.toLowerCase())) {
      score = Math.max(0, score - 3);
      feedback.push('This is a very commonly used password');
    }

    const strength = score >= 6 ? 'Very Strong' : score >= 4 ? 'Strong' : score >= 3 ? 'Medium' : score >= 2 ? 'Weak' : 'Very Weak';

    res.json({ success: true, score, maxScore: 6, strength, feedback });
  } catch {
    res.status(500).json({ success: false, message: 'Password check failed' });
  }
};

// ── IP Lookup ────────────────────────────────────────────────────────────────
exports.ipLookup = async (req, res) => {
  try {
    const { ip } = req.body;
    if (!ip) return res.status(400).json({ success: false, message: 'IP address required' });

    const geo = geoip.lookup(ip);

    if (!geo) {
      // Try to at least get hostname via reverse DNS
      let hostname = null;
      try {
        const hostnames = await dns.reverse(ip);
        hostname = hostnames[0] || null;
      } catch { /* ignore */ }

      return res.status(404).json({
        success: false,
        message: 'No geolocation data found for this IP. It may be a private/local IP address.',
        ip,
        hostname,
      });
    }

    // Reverse DNS for hostname
    let hostname = null;
    try {
      const hostnames = await dns.reverse(ip);
      hostname = hostnames[0] || null;
    } catch { /* ignore */ }

    res.json({
      success: true,
      ip,
      hostname,
      country: geo.country,
      region: geo.region,
      city: geo.city,
      timezone: geo.timezone,
      loc: geo.ll ? geo.ll.join(',') : null,
      org: geo.org || null,
      postal: geo.metro ? String(geo.metro) : null,
      range: geo.range ? geo.range.join(' - ') : null,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'IP lookup failed' });
  }
};

// ── WHOIS Lookup ─────────────────────────────────────────────────────────────
exports.whoisLookup = async (req, res) => {
  try {
    const { domain } = req.body;

    if (!domain || typeof domain !== 'string' || !validator.isFQDN(domain)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or missing domain. Please provide a valid domain name (e.g., google.com).',
      });
    }

    const data = await whois(domain);
    res.json({ success: true, data });
  } catch (error) {
    let message = 'WHOIS lookup failed';
    if (error.code === 'ENOTFOUND' || (error.message && error.message.includes('ENOTFOUND'))) {
      message = 'Domain not found. Please check the domain name.';
    } else if (error.code === 'ECONNREFUSED' || (error.message && error.message.includes('timeout'))) {
      message = 'Network error: Unable to connect to WHOIS server.';
    }
    res.status(500).json({ success: false, message });
  }
};

// ── DNS Lookup ───────────────────────────────────────────────────────────────
exports.dnsLookup = async (req, res) => {
  try {
    const { domain } = req.body;
    if (!domain) return res.status(400).json({ success: false, message: 'Domain required' });

    const records = [];

    const A = await dns.resolve4(domain).catch(() => []);
    A.forEach((v) => records.push({ type: 'A', value: v }));

    const AAAA = await dns.resolve6(domain).catch(() => []);
    AAAA.forEach((v) => records.push({ type: 'AAAA', value: v }));

    const MX = await dns.resolveMx(domain).catch(() => []);
    MX.forEach((v) => records.push({ type: 'MX', value: `${v.exchange} (priority ${v.priority})` }));

    const NS = await dns.resolveNs(domain).catch(() => []);
    NS.forEach((v) => records.push({ type: 'NS', value: v }));

    const TXT = await dns.resolveTxt(domain).catch(() => []);
    TXT.forEach((v) => records.push({ type: 'TXT', value: v.join(' ') }));

    const CNAME = await dns.resolveCname(domain).catch(() => []);
    CNAME.forEach((v) => records.push({ type: 'CNAME', value: v }));

    res.json({ success: true, domain, records });
  } catch (error) {
    res.status(500).json({ success: false, message: 'DNS lookup failed' });
  }
};

// ── Port Scanner ──────────────────────────────────────────────────────────────
exports.portScan = async (req, res) => {
  try {
    const { host } = req.body;
    if (!host) return res.status(400).json({ success: false, message: 'Host required' });

    const PORTS = [21, 22, 23, 25, 53, 80, 110, 143, 443, 465, 587, 993, 995, 3306, 3389, 5432, 6379, 8080, 8443, 27017];
    const SERVICES = {
      21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS',
      80: 'HTTP', 110: 'POP3', 143: 'IMAP', 443: 'HTTPS', 465: 'SMTPS',
      587: 'SMTP', 993: 'IMAPS', 995: 'POP3S', 3306: 'MySQL',
      3389: 'RDP', 5432: 'PostgreSQL', 6379: 'Redis', 8080: 'HTTP-Alt',
      8443: 'HTTPS-Alt', 27017: 'MongoDB',
    };

    const results = await Promise.all(
      PORTS.map(async (port) => {
        const status = await portscanner.checkPortStatus(port, host).catch(() => 'closed');
        return { port, status, service: SERVICES[port] || 'Unknown' };
      })
    );

    res.json({ success: true, host, ports: results });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Port scan failed' });
  }
};

// ── SSL Checker ────────────────────────────────────────────────────────────────
exports.sslChecker = async (req, res) => {
  try {
    const { domain } = req.body;
    if (!domain) return res.status(400).json({ success: false, message: 'Domain required' });

    const cleanDomain = domain.replace(/^https?:\/\//, '').split('/')[0];

    const certData = await new Promise((resolve, reject) => {
      const socket = tls.connect(
        { host: cleanDomain, port: 443, servername: cleanDomain, rejectUnauthorized: false },
        () => {
          const cert = socket.getPeerCertificate(true);
          const protocol = socket.getProtocol();
          socket.destroy();
          resolve({ cert, protocol });
        }
      );
      socket.setTimeout(8000, () => { socket.destroy(); reject(new Error('Connection timed out')); });
      socket.on('error', reject);
    });

    const { cert, protocol } = certData;

    if (!cert || !cert.subject) {
      return res.json({ success: true, valid: false, sslEnabled: false, message: 'No certificate found' });
    }

    const validFrom = cert.valid_from ? new Date(cert.valid_from).toISOString() : null;
    const validTo = cert.valid_to ? new Date(cert.valid_to).toISOString() : null;
    const now = new Date();
    const valid = validTo ? new Date(validTo) > now : false;

    const subjectAltNames = cert.subjectaltname
      ? cert.subjectaltname.split(', ').map((s) => s.replace('DNS:', '').replace('IP:', '').trim())
      : [];

    res.json({
      success: true,
      sslEnabled: true,
      valid,
      subject: cert.subject?.CN || cert.subject?.O || cleanDomain,
      issuer: cert.issuer?.O || cert.issuer?.CN || 'Unknown',
      validFrom,
      validTo,
      protocol,
      serialNumber: cert.serialNumber || null,
      subjectAltNames: subjectAltNames.slice(0, 10),
      fingerprint: cert.fingerprint || null,
    });
  } catch (error) {
    // If TLS connection fails entirely, the site likely has no SSL
    if (error.code === 'ECONNREFUSED' || error.message.includes('timed out')) {
      return res.json({ success: true, sslEnabled: false, valid: false, message: 'Could not connect to port 443' });
    }
    res.json({ success: true, sslEnabled: false, valid: false, message: error.message });
  }
};

// ── Header Analyzer ────────────────────────────────────────────────────────────
exports.headerAnalyzer = async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ success: false, message: 'URL required' });

    const fullUrl = url.startsWith('http') ? url : `https://${url}`;

    const response = await axios.get(fullUrl, {
      timeout: 10000,
      validateStatus: () => true, // accept any status code
      maxRedirects: 5,
    });

    res.json({
      success: true,
      url: fullUrl,
      statusCode: response.status,
      headers: { ...response.headers, statusCode: response.status },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: `Header analysis failed: ${error.message}` });
  }
};

// ── File Hash Checker ──────────────────────────────────────────────────────────
exports.fileHashChecker = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded. Please select a file.' });
    }

    const buffer = req.file.buffer;
    if (buffer.length === 0) {
      return res.status(400).json({ success: false, message: 'Uploaded file is empty.' });
    }

    const md5 = crypto.createHash('md5').update(buffer).digest('hex');
    const sha1 = crypto.createHash('sha1').update(buffer).digest('hex');
    const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
    const sha512 = crypto.createHash('sha512').update(buffer).digest('hex');

    res.json({
      success: true,
      filename: req.file.originalname,
      size: buffer.length,
      md5,
      sha1,
      sha256,
      sha512,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Hash generation failed: ' + error.message });
  }
};
