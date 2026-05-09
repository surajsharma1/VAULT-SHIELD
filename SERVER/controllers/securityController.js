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

// ── Phishing Detection: static data ────────────────────────────────────────

const FREE_HOST_PLATFORMS = [
  'weebly.com','webwave.dev','webflow.io','wix.com','wixsite.com',
  'squarespace.com','wordpress.com','blogger.com','blogspot.com',
  'getresponsesite.com','getresponse.com','mailchimpsites.com',
  'carrd.co','notion.site','sites.google.com','pages.dev',
  'netlify.app','vercel.app','glitch.me','repl.co','replit.dev',
  'github.io','gitlab.io','web.app','firebaseapp.com',
  'mystrikingly.com','strikingly.com','jimdo.com','jimdofree.com',
  'yolasite.com','webnode.com','site123.me','000webhostapp.com',
  'infinityfree.net','freehosting.com','byet.host',
];

const BRAND_KEYWORDS = [
  'paypal','apple','microsoft','google','amazon','netflix',
  'facebook','instagram','twitter','linkedin','whatsapp',
  'chase','bankofamerica','wellsfargo','citibank','hsbc',
  'barclays','santander','lloyds','natwest','halifax',
  'dhl','fedex','ups','usps','royalmail',
  'irs','hmrc','gov','nhs','medicare','socialsecurity',
  'dropbox','onedrive','icloud','docusign','adobe',
  'coinbase','binance','crypto','wallet','blockchain',
  'verify','secure','account','login','signin','update',
  'confirm','validate','suspend','unlock','restore',
];

const BRAND_CANONICAL = new Set([
  'paypal.com','apple.com','microsoft.com','google.com','amazon.com',
  'amazon.co.uk','amazon.in','netflix.com','facebook.com','instagram.com',
  'twitter.com','x.com','linkedin.com','whatsapp.com','chase.com',
  'bankofamerica.com','wellsfargo.com','citibank.com','citigroup.com',
  'hsbc.com','barclays.co.uk','santander.co.uk','lloydsbank.com',
  'natwest.com','halifax.co.uk','dhl.com','fedex.com','ups.com',
  'usps.com','royalmail.com','dropbox.com','onedrive.live.com',
  'icloud.com','docusign.com','adobe.com','coinbase.com','binance.com',
  'docs.google.com','drive.google.com','mail.google.com',
]);

const CRED_PATH_KEYWORDS = [
  'login','signin','sign-in','verify','verification','validate',
  'account','secure','update','confirm','password','credential',
  'auth','reset','recover','unlock','suspend','alert',
  'banking','invoice','payment','billing','checkout',
];

const SUSPICIOUS_PARAMS = [
  'token','key','code','redirect','return','next','goto',
  'session','auth','ref','src','click','track',
];

const SUSPICIOUS_TLDS = [
  '.xyz','.tk','.ml','.cf','.gq','.top','.click','.buzz',
  '.zip','.work','.loan','.online','.site','.live','.stream',
  '.download','.win','.bid','.review','.trade','.racing',
  '.date','.faith','.party','.cricket','.science','.accountant',
];

// ── Phishing / URL Scanner ──────────────────────────────────────────────────
exports.scanUrl = async (req, res) => {
  try {
    const { url } = req.body;

    if (!url || typeof url !== 'string' || !url.trim()) {
      return res.status(400).json({ success: false, message: 'Please enter a valid URL' });
    }

    const normalised = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;

    let parsed;
    try {
      parsed = new URL(normalised);
    } catch {
      return res.status(400).json({ success: false, message: 'Invalid URL format. Example: https://example.com' });
    }

    const hostname = parsed.hostname.toLowerCase();
    const fullUrl  = normalised.toLowerCase();
    const pathname = parsed.pathname.toLowerCase();
    const params   = [...parsed.searchParams.keys()].map(k => k.toLowerCase());

    if (!hostname || hostname.length < 3) {
      return res.status(400).json({ success: false, message: 'Could not extract a valid hostname from the URL.' });
    }

    const parts           = hostname.split('.');
    const registrableDomain = parts.length >= 2 ? parts.slice(-2).join('.') : hostname;
    const tld             = '.' + parts[parts.length - 1];

    let findings  = [];
    let riskScore = 0;
    let ipAddress = null;
    let geoData   = null;

    const addFinding = (label, severity, score, detail = '') => {
      findings.push({ label, severity, detail });
      riskScore += score;
    };

    // Layer 1: Protocol
    if (parsed.protocol !== 'https:') {
      addFinding('Not using HTTPS — connection is unencrypted', 'high', 4);
    }

    // Layer 2: Raw IP
    if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
      addFinding('Uses a raw IP address instead of a domain name', 'high', 5,
        'Legitimate services always use domain names, not raw IPs.');
    }

    // Layer 3: Free hosting platform
    const matchedPlatform = FREE_HOST_PLATFORMS.find(p =>
      hostname === p || hostname.endsWith('.' + p)
    );
    if (matchedPlatform) {
      addFinding(
        `Hosted on free site-builder platform (${matchedPlatform})`,
        'high', 5,
        'Phishers frequently use free hosting services like Weebly, Webwave, and GetResponse to host fake login pages — they are free, anonymous, and look superficially trustworthy.'
      );
    }

    // Layer 4: Brand impersonation
    const matchedBrands = BRAND_KEYWORDS.filter(b => fullUrl.includes(b));
    if (matchedBrands.length > 0 && !BRAND_CANONICAL.has(registrableDomain) && !BRAND_CANONICAL.has(hostname)) {
      if (matchedBrands.length >= 3) {
        addFinding(
          `Multiple brand/security keywords detected: "${matchedBrands.slice(0,4).join('", "')}"`,
          'high', 6,
          'This URL packs in multiple keywords associated with trusted brands or account security. Legitimate services do not need to do this.'
        );
      } else {
        addFinding(
          `Brand keyword in URL: "${matchedBrands[0]}"`,
          'high', 4,
          `The keyword "${matchedBrands[0]}" appears in this URL but "${registrableDomain}" is not the official site. Classic brand impersonation.`
        );
      }
    }

    // Layer 5: Suspicious path keywords
    const matchedPathKw = CRED_PATH_KEYWORDS.filter(kw => pathname.includes(kw));
    if (matchedPathKw.length >= 2) {
      addFinding(
        `Path contains credential-harvesting keywords: "${matchedPathKw.slice(0,3).join('", "')}"`,
        'high', 4,
        'Multiple login/verify/account keywords in the URL path are a strong indicator of a phishing page.'
      );
    } else if (matchedPathKw.length === 1 && matchedPlatform) {
      addFinding(
        `Free-hosted page with login keyword in path ("${matchedPathKw[0]}")`,
        'high', 3,
        'A free hosting platform combined with a login-related path is a very common phishing pattern.'
      );
    }

    // Layer 6: Suspicious TLD
    if (SUSPICIOUS_TLDS.includes(tld)) {
      addFinding(`Suspicious top-level domain (${tld})`, 'high', 4,
        `The "${tld}" TLD is heavily abused in phishing campaigns due to its low cost and lack of vetting.`);
    }

    // Layer 7: Hyphens in domain
    const hyphenCount = (parts[0].match(/-/g) || []).length;
    if (hyphenCount >= 3) {
      addFinding('Excessive hyphens in domain name', 'high', 4,
        `Domains like "${hostname}" with many hyphens are rarely used by legitimate services.`);
    } else if (hyphenCount === 2) {
      addFinding('Multiple hyphens in domain name', 'medium', 2,
        'Repeated hyphens are common in auto-generated phishing domains.');
    }

    // Layer 8: @ in URL
    if (normalised.includes('@')) {
      addFinding('URL contains @ symbol — real destination is hidden after it', 'high', 5,
        'Browsers send everything before @ as credentials. Phishers use this to make fake URLs look like legitimate ones.');
    }

    // Layer 9: Subdomain depth
    if (parts.length >= 5) {
      addFinding(`Very deep subdomain structure (${parts.length} levels)`, 'high', 4,
        `"${hostname}" buries the real domain deep in subdomains — a technique used to trick users scanning URLs quickly.`);
    } else if (parts.length === 4) {
      addFinding('Unusually deep subdomain', 'medium', 2);
    }

    // Layer 10: URL length
    if (normalised.length > 200) {
      addFinding('Extremely long URL (over 200 characters)', 'medium', 3,
        'Very long URLs are designed to prevent users from verifying where the link actually goes.');
    } else if (normalised.length > 100) {
      addFinding('Unusually long URL', 'low', 1);
    }

    // Layer 11: Suspicious query params
    const suspiciousParamHits = params.filter(p => SUSPICIOUS_PARAMS.includes(p));
    if (suspiciousParamHits.length >= 2) {
      addFinding(`Multiple tracking/redirect parameters: "${suspiciousParamHits.join('", "')}"`, 'medium', 2,
        'Multiple redirect or token parameters are used in phishing links to track victims and pass stolen data.');
    }

    // Layer 12: Open redirect
    const redirectVal = parsed.searchParams.get('redirect') || parsed.searchParams.get('return') ||
      parsed.searchParams.get('next') || parsed.searchParams.get('goto') || parsed.searchParams.get('url');
    if (redirectVal && (redirectVal.startsWith('http') || redirectVal.startsWith('//'))) {
      addFinding('Open redirect — URL sends user to a different site', 'high', 5,
        `Redirects to: "${redirectVal.substring(0,80)}". Open redirects disguise phishing destinations behind trusted-looking domains.`);
    }

    // Layer 13: Domain entropy (random-looking)
    const baseDomain      = parts[0];
    const consonantClusters = (baseDomain.match(/[^aeiou\d-]{4,}/gi) || []).length;
    const digitRatio      = (baseDomain.match(/\d/g) || []).length / Math.max(baseDomain.length, 1);
    if (consonantClusters >= 2 || digitRatio > 0.4) {
      addFinding('Domain name appears randomly generated', 'medium', 3,
        `"${baseDomain}" has patterns (consonant clusters or many digits) typical of auto-generated phishing domains.`);
    }

    // Layer 14: DNS resolution
    try {
      const dnsResult = await dns.lookup(hostname);
      ipAddress = dnsResult.address;
      geoData   = geoip.lookup(ipAddress);
    } catch {
      addFinding('DNS lookup failed — domain does not resolve', 'high', 4,
        'The domain cannot be resolved to an IP address. It may be newly registered, taken down, or typo-squatting.');
    }

    // Layer 15: WHOIS domain age
    try {
      const whoisData = await Promise.race([
        whois(registrableDomain),
        new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 5000)),
      ]);
      if (whoisData && whoisData.creationDate) {
        const created = new Date(whoisData.creationDate);
        if (!isNaN(created.getTime())) {
          const ageDays = Math.floor((Date.now() - created) / 86400000);
          if (ageDays < 7)       addFinding('Domain registered within last 7 days', 'high', 6,
            `Registered ${ageDays} day(s) ago. Brand-new domains are overwhelmingly used for phishing.`);
          else if (ageDays < 30) addFinding('Domain registered within last 30 days', 'high', 4,
            `Registered ${ageDays} days ago. Very new domains correlate strongly with phishing activity.`);
          else if (ageDays < 90) addFinding('Domain registered within last 90 days', 'medium', 2,
            `Registered ${ageDays} days ago.`);
        }
      }
    } catch { /* WHOIS optional */ }

    // Layer 16: Live page content analysis
    try {
      const fetchRes = await axios.get(normalised, {
        timeout: 8000,
        maxRedirects: 5,
        validateStatus: () => true,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; DefendLab-Scanner/1.0)' },
        maxContentLength: 500 * 1024,
      });

      const html = typeof fetchRes.data === 'string' ? fetchRes.data.toLowerCase() : '';

      if (html) {
        // Password field (credential harvesting)
        if ((html.match(/type=["']?password["']?/gi) || []).length > 0) {
          addFinding('Page contains a password input field', 'high', 5,
            'This page is actively collecting passwords — a definitive sign of a credential-harvesting phishing page.');
        }

        // Form posts to a different domain
        const formMatches = html.match(/<form[^>]+action=["']([^"']+)["']/gi) || [];
        for (const fm of formMatches) {
          const actionMatch = fm.match(/action=["']([^"']+)["']/i);
          if (actionMatch) {
            try {
              const actionUrl = new URL(actionMatch[1], normalised);
              if (actionUrl.hostname && actionUrl.hostname !== hostname) {
                addFinding(
                  `Form submits data to a different domain (${actionUrl.hostname})`,
                  'high', 6,
                  'The form on this page sends your data to a third-party domain — a definitive data-exfiltration indicator.'
                );
              }
            } catch { /* ignore */ }
          }
        }

        // Page title brand mismatch
        const titleMatch = html.match(/<title[^>]*>([^<]{1,100})<\/title>/i);
        if (titleMatch) {
          const title = titleMatch[1].toLowerCase();
          const titleBrand = BRAND_KEYWORDS.find(b => title.includes(b));
          if (titleBrand && !BRAND_CANONICAL.has(registrableDomain) && !BRAND_CANONICAL.has(hostname)) {
            addFinding(
              `Page title references "${titleBrand}" but domain is not the official site`,
              'high', 5,
              `Page calls itself "${titleMatch[1].trim()}" but is hosted on "${hostname}". Classic brand spoofing.`
            );
          }
        }

        // JS redirection
        if (html.includes('window.location') || html.includes('document.location')) {
          addFinding('Page uses JavaScript redirection', 'medium', 2,
            'JS redirects bounce victims through multiple URLs to hide the final phishing destination.');
        }
      }
    } catch { /* content fetch is best-effort */ }

    // Final scoring
    const level =
      riskScore >= 10 ? 'HIGH'   :
      riskScore >= 5  ? 'MEDIUM' :
      riskScore >= 2  ? 'LOW'    : 'SAFE';

    res.json({
      success: true,
      url: normalised,
      hostname,
      registrableDomain,
      findings,
      riskScore,
      level,
      ipAddress,
      geoData,
      scannedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[scanUrl]', error);
    res.status(500).json({ success: false, message: `URL scan failed: ${error.message}` });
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

    if (!domain || typeof domain !== 'string' || !domain.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or missing domain. Please provide a valid domain name (e.g., google.com).',
      });
    }

    // Strip protocol (https://), path, query string, port — keep just the hostname
    let clean = domain.trim();
    try {
      if (/^https?:\/\//i.test(clean)) {
        clean = new URL(clean).hostname;
      } else if (clean.includes('/')) {
        clean = clean.split('/')[0];
      }
    } catch { /* fallback to raw input */ }

    // Remove port if present (e.g. example.com:8080)
    clean = clean.split(':')[0].toLowerCase();

    if (!validator.isFQDN(clean)) {
      return res.status(400).json({
        success: false,
        message: `"${clean}" is not a valid domain name. Please enter just the domain (e.g., google.com).`,
      });
    }

    const data = await whois(clean);
    res.json({ success: true, domain: clean, data });
  } catch (error) {
    console.error('[whoisLookup]', error);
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
    if (!domain || typeof domain !== 'string' || !domain.trim()) {
      return res.status(400).json({ success: false, message: 'Domain required' });
    }

    // Strip protocol and path — accept full URLs or bare domains
    let clean = domain.trim();
    try {
      if (/^https?:\/\//i.test(clean)) {
        clean = new URL(clean).hostname;
      } else if (clean.includes('/')) {
        clean = clean.split('/')[0];
      }
    } catch { /* fallback */ }
    clean = clean.split(':')[0].toLowerCase();

    if (!validator.isFQDN(clean)) {
      return res.status(400).json({
        success: false,
        message: `"${clean}" is not a valid domain. Enter just the domain name (e.g., google.com).`,
      });
    }

    const records = [];

    const A = await dns.resolve4(clean).catch(() => []);
    A.forEach((v) => records.push({ type: 'A', value: v }));

    const AAAA = await dns.resolve6(clean).catch(() => []);
    AAAA.forEach((v) => records.push({ type: 'AAAA', value: v }));

    const MX = await dns.resolveMx(clean).catch(() => []);
    MX.forEach((v) => records.push({ type: 'MX', value: `${v.exchange} (priority ${v.priority})` }));

    const NS = await dns.resolveNs(clean).catch(() => []);
    NS.forEach((v) => records.push({ type: 'NS', value: v }));

    const TXT = await dns.resolveTxt(clean).catch(() => []);
    TXT.forEach((v) => records.push({ type: 'TXT', value: v.join(' ') }));

    const CNAME = await dns.resolveCname(clean).catch(() => []);
    CNAME.forEach((v) => records.push({ type: 'CNAME', value: v }));

    res.json({ success: true, domain: clean, records });
  } catch (error) {
    console.error('[dnsLookup]', error);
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
