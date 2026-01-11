// Middleware do autoryzacji uploadu plików
import crypto from 'crypto';

// Klucz API dla zaufanych użytkowników (możesz zmienić w .env)
const API_KEY = process.env.UPLOAD_API_KEY || 'kupmax-secure-upload-2025';

// Tokeny sesji
const activeSessions = new Map();
const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 godziny

// Generuj token sesji
export function generateSessionToken(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SESSION_DURATION;
  
  activeSessions.set(token, {
    userId,
    expiresAt,
    createdAt: Date.now()
  });
  
  return token;
}

// Sprawdź token sesji
export function validateSessionToken(token) {
  const session = activeSessions.get(token);
  
  if (!session) {
    return { valid: false, error: 'Invalid session token' };
  }
  
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(token);
    return { valid: false, error: 'Session expired' };
  }
  
  return { valid: true, session };
}

// Sprawdź klucz API
export function validateApiKey(apiKey) {
  if (!apiKey) {
    return { valid: false, error: 'API key required' };
  }
  
  if (apiKey !== API_KEY) {
    return { valid: false, error: 'Invalid API key' };
  }
  
  return { valid: true };
}

// Middleware do autoryzacji uploadu
export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const apiKey = req.headers['x-api-key'];
  
  // Sprawdź token Bearer
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const tokenValidation = validateSessionToken(token);
    
    if (tokenValidation.valid) {
      req.user = tokenValidation.session;
      return next();
    }
  }
  
  // Sprawdź klucz API
  if (apiKey) {
    const apiKeyValidation = validateApiKey(apiKey);
    if (apiKeyValidation.valid) {
      req.user = { type: 'api_key' };
      return next();
    }
  }
  
  return res.status(401).json({
    success: false,
    error: 'Authentication required'
  });
}

// Middleware do sprawdzania uprawnień admina
export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
  }
  
  // Tutaj możesz dodać logikę sprawdzania uprawnień admina
  // Na razie zakładamy że każdy zalogowany użytkownik może uploadować
  
  next();
}

// Generuj token CSRF
export function generateCSRFToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Sprawdź token CSRF
export function validateCSRFToken(token, expectedToken) {
  if (!token || !expectedToken) {
    return { valid: false, error: 'CSRF token required' };
  }
  
  if (token !== expectedToken) {
    return { valid: false, error: 'Invalid CSRF token' };
  }
  
  return { valid: true };
}

// Wyczyść wygasłe sesje
export function cleanupExpiredSessions() {
  const now = Date.now();
  for (const [token, session] of activeSessions.entries()) {
    if (now > session.expiresAt) {
      activeSessions.delete(token);
    }
  }
}

// Uruchom czyszczenie co godzinę
setInterval(cleanupExpiredSessions, 60 * 60 * 1000);
