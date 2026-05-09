import React, { useState } from 'react';
import Sidebar from '../component/sidebar';
import Navbar from '../component/navbar';
import { useAuth } from '../context/authcontext';
import { dnsLookupApi } from '../services/securityservices';

export default function DnsLookup() {
  const { user } = useAuth();
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setResult(null);
    setError('');
    try {
      // Accept full URLs or bare domains — extract hostname if needed
      let domain = input.trim();
      try {
        if (/^https?:\/\//i.test(domain)) {
          domain = new URL(domain).hostname;
        } else if (domain.includes('/')) {
          domain = domain.split('/')[0];
        }
      } catch { /* send as-is, server will validate */ }
      domain = domain.split(':')[0];

      const data = await dnsLookupApi(user.token, domain);
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // result can be { records: [{ type, value, ttl }] } or an object of arrays keyed by type
  const normaliseRecords = (data) => {
    if (!data) return [];
    if (Array.isArray(data.records)) return data.records;
    // server returns { A: [...], MX: [...], ... }
    const types = ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME', 'SOA', 'PTR'];
    const records = [];
    types.forEach((type) => {
      if (Array.isArray(data[type])) {
        data[type].forEach((val) => records.push({ type, value: typeof val === 'object' ? JSON.stringify(val) : val }));
      } else if (data[type]) {
        records.push({ type, value: String(data[type]) });
      }
    });
    return records;
  };

  const records = normaliseRecords(result);

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Navbar title="DNS Lookup" />
        <div className="page-body">
          <div className="tool-card">
            <div className="tool-title">DNS Record Lookup</div>
            <div className="tool-sub">Retrieve A, AAAA, MX, NS, TXT, CNAME and other DNS records for any domain.</div>
            <div className="tool-row">
              <input
                className="form-input"
                value={input}
                onChange={(e) => { setInput(e.target.value); setResult(null); setError(''); }}
                placeholder="e.g. google.com or https://google.com"
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              />
              <button className="btn btn-primary" onClick={handleSubmit} disabled={loading || !input.trim()}>
                {loading ? 'Querying...' : 'Lookup'}
              </button>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {result && (
            <div className="result-card">
              <div className="section-head" style={{ marginBottom: '14px' }}>DNS Records for {input}</div>
              {records.length === 0 ? (
                <p style={{ color: 'var(--text2)', fontSize: '13px' }}>No DNS records found for this domain.</p>
              ) : (
                records.map((rec, i) => (
                  <div key={i} className="dns-record">
                    <span className="dns-type">{rec.type}</span>
                    <div>
                      <div className="dns-val">{rec.value}</div>
                      {rec.ttl && (
                        <div style={{ fontSize: '11px', color: 'var(--text3)', marginTop: '2px' }}>
                          TTL: {rec.ttl}s
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
