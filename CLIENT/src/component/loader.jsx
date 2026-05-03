import React from 'react';

export default function Loader() {
  return (
    <div className="loader-container">
      <div className="spinner"></div>
      <p style={{ fontSize: '13px', color: 'var(--text2)' }}>Loading...</p>
    </div>
  );
}
