import React from 'react';

export default function Navbar({ title }) {
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });

  return (
    <header className="navbar">
      <h1 className="page-title">{title}</h1>
      <span className="navbar-right">{today}</span>
    </header>
  );
}
