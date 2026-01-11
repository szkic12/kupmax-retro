import { useState } from 'react';

// Prosty system autoryzacji administratora dla webringu
// Używa hasła administratora z zmiennych środowiskowych

/**
 * Sprawdza czy użytkownik jest administratorem
 * @param {string} adminPassword - Hasło przesłane przez użytkownika
 * @returns {boolean} - Czy użytkownik jest administratorem
 */
export function isAdmin(adminPassword) {
  const expectedPassword = process.env.WEBRING_ADMIN_PASSWORD || 'admin123';
  return adminPassword === expectedPassword;
}

/**
 * Middleware do sprawdzania autoryzacji administratora
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 * @param {Function} next - Next function
 */
export function requireAdmin(req, res, next) {
  const adminPassword = req.headers['x-admin-password'] || req.query.adminPassword;
  
  if (!adminPassword) {
    return res.status(401).json({
      success: false,
      error: 'Admin authentication required'
    });
  }
  
  if (!isAdmin(adminPassword)) {
    return res.status(403).json({
      success: false,
      error: 'Invalid admin password'
    });
  }
  
  next();
}

/**
 * Hook React do sprawdzania statusu administratora
 * @returns {Object} - Status administratora i funkcje
 */
export function useAdminAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  const login = (password) => {
    const authenticated = isAdmin(password);
    setIsAuthenticated(authenticated);
    return authenticated;
  };
  
  const logout = () => {
    setIsAuthenticated(false);
  };
  
  return {
    isAuthenticated,
    login,
    logout
  };
}
