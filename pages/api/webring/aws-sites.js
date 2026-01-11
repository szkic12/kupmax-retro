// AWS S3 Webring API - Production Ready
import { WebringS3Service } from '../../../lib/webring-s3-service';

// Helper do walidacji URL
function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

// Helper do generowania ID
function generateId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const webringService = new WebringS3Service();

  if (req.method === 'GET') {
    try {
      const { category, search, limit = 50, page = 1 } = req.query;

      // Pobierz dane z S3
      const result = await webringService.getWebringData();

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch webring data');
      }

      const webringData = result.data;
      let sites = webringData.sites || [];

      // Filtrowanie po kategorii
      if (category) {
        sites = sites.filter(site => site.category === category);
      }

      // Wyszukiwanie po nazwie/opisie/tagach
      if (search) {
        const searchLower = search.toLowerCase();
        sites = sites.filter(site => 
          site.name?.toLowerCase().includes(searchLower) ||
          site.description?.toLowerCase().includes(searchLower) ||
          site.tags?.some(tag => tag.toLowerCase().includes(searchLower))
        );
      }

      // Sortowanie po dacie dodania (najnowsze pierwsze)
      sites.sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));

      // Paginacja
      const pageSize = parseInt(limit);
      const startIndex = (parseInt(page) - 1) * pageSize;
      const endIndex = startIndex + pageSize;
      const paginatedSites = sites.slice(startIndex, endIndex);

      // Pobierz wszystkie kategorie
      const categories = [...new Set(sites.map(site => site.category).filter(Boolean))];

      // Statystyki
      const stats = {
        totalSites: sites.length,
        lastUpdated: webringData.stats?.lastUpdated || new Date().toISOString(),
        activeUsers: Math.floor(Math.random() * 1000) + 500, // Mock data
        dailyVisits: Math.floor(Math.random() * 5000) + 1000 // Mock data
      };

      res.status(200).json({
        success: true,
        sites: paginatedSites,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(sites.length / pageSize),
          totalSites: sites.length,
          hasNext: endIndex < sites.length,
          hasPrev: startIndex > 0
        },
        categories,
        stats
      });

    } catch (error) {
      console.error('AWS S3 Error:', error);
      
      // Fallback do lokalnego JSON jeśli AWS nie działa
      return res.status(503).json({
        success: false,
        error: 'AWS S3 connection failed. Please use the local JSON API.',
        fallbackUrl: '/api/webring/sites'
      });
    }
  } else if (req.method === 'POST') {
    try {
      const { name, url, description, category, owner, tags } = req.body;

      // Walidacja
      if (!name || !url || !description) {
        return res.status(400).json({
          success: false,
          error: 'Name, URL, and description are required'
        });
      }

      if (!isValidUrl(url)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid URL format'
        });
      }

      // Pobierz aktualne dane
      const result = await webringService.getWebringData();

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch webring data');
      }

      const webringData = result.data;

      // Sprawdź czy URL już istnieje
      const existingSite = webringData.sites.find(site => site.url === url);
      if (existingSite) {
        return res.status(400).json({
          success: false,
          error: 'Site with this URL already exists in the webring'
        });
      }

      const newSite = {
        id: generateId(),
        name: name.trim(),
        url: url.trim(),
        description: description.trim(),
        category: (category || 'retro').trim(),
        owner: (owner || 'Anonymous').trim(),
        tags: Array.isArray(tags) ? tags : (tags || '').split(',').map(tag => tag.trim()).filter(tag => tag),
        addedAt: new Date().toISOString(),
        status: 'pending', // pending, approved, rejected
        views: 0,
        clicks: 0
      };

      // Dodaj nową stronę
      webringData.sites.push(newSite);
      
      // Aktualizuj statystyki
      webringData.stats.totalSites = webringData.sites.length;
      webringData.stats.lastUpdated = new Date().toISOString();
      
      // Zapisz do S3
      await webringService.saveWebringData(webringData);

      res.status(201).json({
        success: true,
        site: newSite,
        message: 'Site submitted to webring successfully! It will be reviewed before publishing.'
      });

    } catch (error) {
      console.error('AWS S3 POST Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to add site to webring',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  } else {
    res.status(405).json({
      success: false,
      error: 'Method not allowed'
    });
  }
}
