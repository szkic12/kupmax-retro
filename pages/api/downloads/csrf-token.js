// Endpoint do generowania tokena CSRF dla uploadu
import { generateCSRFToken } from '../../../lib/auth-middleware';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed',
    });
  }

  try {
    const csrfToken = generateCSRFToken();
    
    // Ustaw token w cookie (opcjonalnie)
    res.setHeader('Set-Cookie', `csrf_token=${csrfToken}; HttpOnly; Secure; SameSite=Strict; Path=/`);
    
    res.status(200).json({
      success: true,
      csrfToken,
      expiresIn: '1 hour'
    });
  } catch (error) {
    console.error('Error generating CSRF token:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
}
