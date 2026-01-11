// API do dodawania stron webringu z AWS S3
import WebringS3Service from '../../../lib/webring-s3-service';
import { requireAuth } from '../../../lib/auth-middleware';

// Rate limiting storage
const addSiteAttempts = new Map();
const MAX_ADD_SITES_PER_HOUR = 5;
const ADD_SITE_WINDOW_MS = 60 * 60 * 1000; // 1 hour

// Funkcja do sprawdzania rate limitingu
function checkRateLimit(ip) {
  const now = Date.now();
  const userAttempts = addSiteAttempts.get(ip) || [];
  
  // Usuń stare próby
  const recentAttempts = userAttempts.filter(time => now - time < ADD_SITE_WINDOW_MS);
  
  if (recentAttempts.length >= MAX_ADD_SITES_PER_HOUR) {
    return false;
  }
  
  recentAttempts.push(now);
  addSiteAttempts.set(ip, recentAttempts);
  return true;
}

// Funkcja do walidacji URL
function isValidUrl(string) {
  try {
    const url = new URL(string);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

// Funkcja do walidacji danych formularza
function validateFormData(formData) {
  const { name, url, description, category, owner, tags } = formData;

  // Walidacja nazwy
  if (!name || name.trim().length < 2) {
    return { valid: false, error: 'Name must be at least 2 characters long' };
  }

  if (name.length > 100) {
    return { valid: false, error: 'Name must be less than 100 characters' };
  }

  // Walidacja URL
  if (!url || !isValidUrl(url)) {
    return { valid: false, error: 'Valid URL is required (http:// or https://)' };
  }

  // Walidacja opisu
  if (!description || description.trim().length < 10) {
    return { valid: false, error: 'Description must be at least 10 characters long' };
  }

  if (description.length > 500) {
    return { valid: false, error: 'Description must be less than 500 characters' };
  }

  // Walidacja kategorii
  if (category && category.length > 50) {
    return { valid: false, error: 'Category must be less than 50 characters' };
  }

  // Walidacja właściciela
  if (owner && owner.length > 100) {
    return { valid: false, error: 'Owner name must be less than 100 characters' };
  }

  // Walidacja tagów
  if (tags && tags.length > 10) {
    return { valid: false, error: 'Maximum 10 tags allowed' };
  }

  return { valid: true };
}

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed'
    });
  }

  try {
    // Sprawdź autoryzację (opcjonalnie - można wyłączyć dla publicznego dodawania)
    const authResult = await new Promise((resolve) => {
      requireAuth(req, res, (err) => {
        if (err) {
          resolve({ valid: false, error: err.message });
        } else {
          resolve({ valid: true });
        }
      });
    });

    // Rate limiting - użyj IP klienta
    const clientIP = req.headers['x-forwarded-for'] || 
                    req.connection.remoteAddress || 
                    req.socket.remoteAddress;
    
    if (!checkRateLimit(clientIP)) {
      return res.status(429).json({
        success: false,
        error: 'Too many site addition attempts. Please try again later.',
      });
    }

    // Pobierz dane z body
    const { name, url, description, category, owner, tags, icon } = req.body;

    // Walidacja danych
    const validation = validateFormData({ name, url, description, category, owner, tags });
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.error,
      });
    }

    // Przygotuj dane strony
    const siteData = {
      name: name.trim(),
      url: url.trim(),
      description: description.trim(),
      category: (category || 'retro').trim(),
      owner: (owner || 'Anonymous').trim(),
      tags: Array.isArray(tags) ? tags : (tags || '').split(',').map(tag => tag.trim()).filter(tag => tag),
      icon: icon || '🌐'
    };

    // Dodaj stronę do webringu w S3
    const addResult = await WebringS3Service.addSite(siteData);

    if (!addResult.success) {
      return res.status(400).json({
        success: false,
        error: addResult.error,
      });
    }

    // Cache control headers
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    
    // Zwróć sukces
    res.status(200).json({
      success: true,
      site: addResult.site,
      message: 'Site added successfully to webring',
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error adding site to webring:', error);
    
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      timestamp: new Date().toISOString(),
    });
  }
}
