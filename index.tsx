/**
 * Application Entry Point
 * T014: Wrap App.tsx with AuthProvider and ClinicProvider contexts
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import { ClinicProvider } from './contexts/ClinicContext';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <AuthProvider>
      <ClinicProvider>
        <App />
      </ClinicProvider>
    </AuthProvider>
  </React.StrictMode>
);
