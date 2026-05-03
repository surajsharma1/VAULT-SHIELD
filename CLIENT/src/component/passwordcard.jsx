import React, { useState } from 'react';

const IconEdit = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
    <path d="M11.5 1.5l3 3L5 14H2v-3L11.5 1.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);
const IconDelete = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
    <path d="M2 4h12M6 4V2h4v2M5 4l1 10h4l1-10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function PasswordCard({ entry, onEdit, onDelete, onBreachCheck }) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(entry.password).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const initial = entry.siteName?.[0]?.toUpperCase() || '?';

  return (
    <div className="pw-card">
      <div className="pw-card-head">
        <div className="site-chip">
          <div className="site-letter">{initial}</div>
          <div>
            <div className="site-name">{entry.siteName}</div>
            {entry.siteUrl && <div className="site-url">{entry.siteUrl}</div>}
          </div>
        </div>
        <div className="card-actions">
          <button className="btn-icon" onClick={() => onEdit(entry)} title="Edit">
            <IconEdit />
          </button>
          <button className="btn-icon del" onClick={() => onDelete(entry._id)} title="Delete">
            <IconDelete />
          </button>
        </div>
      </div>

      <div className="pw-card-body">
        <div className="field-row">
          <span className="field-key">User</span>
          <span className="field-val plain">{entry.username}</span>
        </div>
        <div className="field-row">
          <span className="field-key">Password</span>
          <span className="field-val">{show ? entry.password : '••••••••••'}</span>
          <div className="pw-actions">
            <button className="btn-sm" onClick={() => setShow(!show)}>
              {show ? 'Hide' : 'Show'}
            </button>
            <button className="btn-sm" onClick={copy}>
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <button className="btn-sm warn" onClick={() => onBreachCheck(entry.password)}>
              Breach?
            </button>
          </div>
        </div>
        {entry.notes && (
          <div className="field-row">
            <span className="field-key">Notes</span>
            <span className="field-val plain">{entry.notes}</span>
          </div>
        )}
      </div>
    </div>
  );
}
