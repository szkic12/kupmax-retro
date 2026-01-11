import WebringS3Service from '../../../lib/webring-s3-service';
import { isAdmin } from '../../../lib/admin-auth';
import rateLimiter from '../../../lib/rate-limiter';

// Rate limiting: max 10 usunięć na godzinę
const deleteLimiter = rateLimiter({
  max: 10,
  windowMs: 60 * 60 * 1000, // 1 godzina
  message: 'Zbyt wiele prób usunięcia stron. Spróbuj ponownie za godzinę.'
});

export default async function handler(req, res) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ 
      success: false, 
      error: 'Metoda nieobsługiwana. Użyj DELETE.' 
    });
  }

  // Sprawdź autoryzację administratora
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

  try {
    // Rate limiting
    await deleteLimiter(req, res);
  } catch (error) {
    return res.status(429).json({ 
      success: false, 
      error: error.message 
    });
  }

  try {
    const { siteId } = req.query;
    
    if (!siteId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Brakuje ID strony do usunięcia' 
      });
    }

    const result = await WebringS3Service.deleteSite(siteId);

    if (result.success) {
      return res.status(200).json({ success: true, message: 'Site deleted successfully' });
    } else {
      return res.status(500).json({ success: false, error: result.error });
    }

  } catch (error) {
    console.error('Błąd podczas usuwania strony:', error);
    
    return res.status(500).json({ 
      success: false, 
      error: 'Wewnętrzny błąd serwera podczas usuwania strony' 
    });
  }
}
