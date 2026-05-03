import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/authcontext';
import Loader from './component/loader';

import Login from './pages/login';
import Register from './pages/register';
import Dashboard from './pages/dashboard';
import Vault from './pages/vault';
import PhishingChecker from './pages/phishingchecker';
import PasswordStrength from './pages/PasswordStrength';
import IpLookup from './pages/IpLookup';
import WhoisLookup from './pages/WhoisLookup';
import DnsLookup from './pages/DnsLookup';
import PortScanner from './pages/PortScanner';
import SSLChecker from './pages/SSLChecker';
import HeaderAnalyzer from './pages/HeaderAnalyzer';
import FileHashChecker from './pages/FileHashChecker';
import Settings from './pages/settings';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Loader />;
  return user ? children : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Loader />;
  return user ? <Navigate to="/dashboard" replace /> : children;
};

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

      {/* Private — core */}
      <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/vault"     element={<PrivateRoute><Vault /></PrivateRoute>} />
      <Route path="/phishing"  element={<PrivateRoute><PhishingChecker /></PrivateRoute>} />
      <Route path="/settings"  element={<PrivateRoute><Settings /></PrivateRoute>} />

      {/* Private — security tools */}
      <Route path="/password-strength" element={<PrivateRoute><PasswordStrength /></PrivateRoute>} />
      <Route path="/ip-lookup"         element={<PrivateRoute><IpLookup /></PrivateRoute>} />
      <Route path="/whois"             element={<PrivateRoute><WhoisLookup /></PrivateRoute>} />
      <Route path="/dns"               element={<PrivateRoute><DnsLookup /></PrivateRoute>} />
      <Route path="/ports"             element={<PrivateRoute><PortScanner /></PrivateRoute>} />
      <Route path="/ssl"               element={<PrivateRoute><SSLChecker /></PrivateRoute>} />
      <Route path="/headers"           element={<PrivateRoute><HeaderAnalyzer /></PrivateRoute>} />
      <Route path="/hash"              element={<PrivateRoute><FileHashChecker /></PrivateRoute>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
