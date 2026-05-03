import React, { useState, useRef } from 'react';
import Sidebar from '../component/sidebar';
import Navbar from '../component/navbar';
import { useAuth } from '../context/authcontext';
import { fileHashApi } from '../services/securityservices';

const formatBytes = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const HASH_TYPES = ['MD5', 'SHA-1', 'SHA-256', 'SHA-512'];

export default function FileHashChecker() {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [copiedHash, setCopiedHash] = useState('');
  const fileRef = useRef();

  const handleFile = (f) => {
    setFile(f);
    setResult(null);
    setError('');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleSubmit = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    try {
      const data = await fileHashApi(user.token, file);
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const copyHash = (hash, label) => {
    navigator.clipboard.writeText(hash).catch(() => {});
    setCopiedHash(label);
    setTimeout(() => setCopiedHash(''), 1500);
  };

  const getHashes = (data) => {
    if (!data) return [];
    const keys = ['md5', 'sha1', 'sha256', 'sha512', 'MD5', 'SHA1', 'SHA256', 'SHA512'];
    return keys
      .filter((k) => data[k])
      .map((k) => ({ label: k.toUpperCase().replace('SHA', 'SHA-'), value: data[k] }));
  };

  const hashes = getHashes(result);

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Navbar title="File Hash Checker" />
        <div className="page-body">
          <div className="tool-card">
            <div className="tool-title">File Hash Checker</div>
            <div className="tool-sub">
              Generate MD5, SHA-1, SHA-256, and SHA-512 hashes for any file to verify its integrity.
            </div>

            {/* Drop zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileRef.current.click()}
              style={{
                border: `2px dashed ${dragging ? 'var(--green)' : file ? 'rgba(0,217,126,0.3)' : 'var(--border)'}`,
                borderRadius: 'var(--radius)',
                padding: '32px 20px',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'border-color 0.15s',
                background: dragging ? 'var(--green-dim)' : file ? 'rgba(0,217,126,0.05)' : 'var(--bg)',
                marginBottom: '14px',
              }}
            >
              <input
                ref={fileRef}
                type="file"
                style={{ display: 'none' }}
                onChange={(e) => { if (e.target.files[0]) handleFile(e.target.files[0]); }}
              />
              <div style={{ fontSize: '28px', marginBottom: '8px' }}>{file ? '📄' : '📂'}</div>
              {file ? (
                <>
                  <div style={{ fontSize: '13px', fontWeight: 600 }}>{file.name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text2)', marginTop: '2px' }}>
                    {formatBytes(file.size)} — {file.type || 'unknown type'}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '3px' }}>
                    Drop a file here or click to browse
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text2)' }}>Any file type accepted</div>
                </>
              )}
            </div>

            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={!file || loading}
              style={{ width: '100%' }}
            >
              {loading ? 'Computing hashes...' : 'Generate Hashes'}
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {result && hashes.length > 0 && (
            <div className="result-card">
              <div className="section-head" style={{ marginBottom: '14px' }}>
                Hash Results — {file?.name}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {hashes.map(({ label, value }) => (
                  <div key={label} style={{ background: 'var(--surface2)', borderRadius: 'var(--radius)', padding: '12px 14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span className="badge badge-green">{label}</span>
                      <button
                        className="btn-sm"
                        onClick={() => copyHash(value, label)}
                      >
                        {copiedHash === label ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    <div className="hash-output">{value}</div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '16px', padding: '12px 14px', background: 'var(--surface2)', borderRadius: 'var(--radius)' }}>
                <div style={{ fontSize: '12px', color: 'var(--text2)', lineHeight: 1.6 }}>
                  💡 <strong style={{ color: 'var(--text)' }}>How to verify:</strong> Compare the SHA-256 hash above with the one published on the official download page.
                  If they match exactly, the file has not been tampered with.
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
