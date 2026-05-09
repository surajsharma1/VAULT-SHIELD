const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

const authHeader = (token) => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token}`,
});

export const scanUrlApi = async (token, url) => {
  const res = await fetch(`${API}/api/security/scan-url`, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify({ url }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'URL scan failed');
  return data;
};

export const checkPasswordStrengthApi = async (token, password) => {
  const res = await fetch(`${API}/api/security/password-strength`, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify({ password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Password check failed');
  return data;
};

export const ipLookupApi = async (token, ip) => {
  const res = await fetch(`${API}/api/security/ip-lookup`, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify({ ip }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'IP lookup failed');
  return data;
};

export const whoisLookupApi = async (token, domain) => {
  const res = await fetch(`${API}/api/security/whois`, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify({ domain }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'WHOIS lookup failed');
  return data;
};

export const dnsLookupApi = async (token, domain) => {
  const res = await fetch(`${API}/api/security/dns-lookup`, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify({ domain }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'DNS lookup failed');
  return data;
};

export const portScanApi = async (token, host) => {
  const res = await fetch(`${API}/api/security/port-scan`, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify({ host }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Port scan failed');
  return data;
};

export const sslCheckerApi = async (token, domain) => {
  const res = await fetch(`${API}/api/security/ssl-check`, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify({ domain }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'SSL check failed');
  return data;
};

export const headerAnalyzerApi = async (token, url) => {
  const res = await fetch(`${API}/api/security/header-analysis`, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify({ url }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Header analysis failed');
  return data;
};

export const fileHashApi = async (token, file) => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API}/api/security/file-hash`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'File hash failed');
  return data;
};
