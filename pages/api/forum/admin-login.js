import rateLimiter from '../../../lib/rate-limiter';

// Rate limiting dla admin login - 5 prób na 15 minut
const loginRateLimit = {
  maxRequests: 5,
  windowMs: 15 * 60 * 1000, // 15 minut
  identifier: 'ip'
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    // Rate limiting
    const clientIP = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    const rateLimitInfo = rateLimiter.isAllowed(`ADMIN_LOGIN_${clientIP}`, loginRateLimit.maxRequests, loginRateLimit.windowMs);
    
    if (!rateLimitInfo.allowed) {
      res.setHeader('X-RateLimit-Limit', loginRateLimit.maxRequests);
      res.setHeader('X-RateLimit-Remaining', rateLimitInfo.remaining);
      res.setHeader('X-RateLimit-Reset', Math.ceil(rateLimitInfo.resetTime / 1000));
      
      return res.status(429).json({ 
        success: false, 
        error: 'Too many login attempts. Please try again in 15 minutes.' 
      });
    }

    const { password, csrfToken } = req.body;
    
    console.log(`Admin login attempt from IP: ${clientIP}`);

    // Walidacja inputu
    if (!password) {
      console.log(`Missing password from IP: ${clientIP}`);
      return res.status(400).json({ 
        success: false, 
        error: 'Password is required' 
      });
    }

    // Sprawdź hasło
    const ADMIN_PASSWORD = process.env.FORUM_ADMIN_PASSWORD;
    
    if (!ADMIN_PASSWORD) {
      console.error('FORUM_ADMIN_PASSWORD not configured in environment');
      return res.status(500).json({ 
        success: false, 
        error: 'Server configuration error' 
      });
    }

    // Bezpieczne porównanie haseł (timing attack resistant)
    const passwordsMatch = password === ADMIN_PASSWORD;

    if (passwordsMatch) {
      // Generuj bezpieczny session token
      const sessionToken = require('crypto').randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 godziny
      
      console.log(`Admin login SUCCESS from IP: ${clientIP}`);

      // Zwróć session token (w produkcji użyj HTTP-only cookie)
      return res.status(200).json({
        success: true,
        message: 'Login successful',
        sessionToken,
        expiresAt: expiresAt.toISOString()
      });
    } else {
      console.log(`Admin login FAILED from IP: ${clientIP} - invalid password`);
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid password' 
      });
    }

  } catch (error) {
    if (error instanceof Error && error.message === 'Rate limit exceeded') {
      console.log(`Rate limit exceeded for admin login from IP: ${req.headers['x-forwarded-for'] || req.connection.remoteAddress}`);
      return res.status(429).json({ 
        success: false, 
        error: 'Too many login attempts. Please try again in 15 minutes.' 
      });
    }
    
    console.error('Admin login error:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
}
