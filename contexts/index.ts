/**
 * Contexts - Barrel Export
 * Single entry point for all React context providers and hooks
 */

// Authentication context
export { AuthProvider, useAuth } from './AuthContext';
export { default as AuthContext } from './AuthContext';

// Clinic data context
export { ClinicProvider, useClinic } from './ClinicContext';
export { default as ClinicContext } from './ClinicContext';

// Connectivity/sync context
export { ConnectivityProvider, useConnectivity } from './ConnectivityContext';
export { default as ConnectivityContext } from './ConnectivityContext';
