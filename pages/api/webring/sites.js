// Professional Webring API - uses AWS S3 with 2025 best practices
import WebringS3Service from '../../../lib/webring-s3-service';
import { withRateLimit } from '../../../lib/rate-limiter';

// Rate limiting configuration
const rateLimitOptions = {
  maxRequests: 100, // 100 requests per window
  windowMs: 15 * 60 * 1000, // 15 minutes
  identifier: 'ip'
};

// Stricter rate limiting for POST requests (adding sites)
const postRateLimitOptions = {
  maxRequests: 10, // Only 10 site additions per window
  windowMs: 15 * 60 * 1000, // 15 minutes
  identifier: 'ip'
};

async function handler(req, res) {
  console.log('DEBUG: AWS_ACCESS_KEY_ID:', process.env.AWS_ACCESS_KEY_ID);
  console.log('DEBUG: AWS_SECRET_ACCESS_KEY is set:', !!process.env.AWS_SECRET_ACCESS_KEY);

  // Enhanced CORS headers for modern browsers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Cache-Control, X-RateLimit-*');
  res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    try {
      const { category, search, limit = 50, page = 1 } = req.query;
      
      // Input validation
      const pageNum = Math.max(1, parseInt(page) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 50)); // Max 100 per page
      
      // Pobierz dane z AWS S3
      const webringData = await WebringS3Service.getWebringData();
      
      if (!webringData.success) {
        return res.status(500).json({
          success: false,
          error: webringData.error,
          timestamp: new Date().toISOString()
        });
      }

      let sites = webringData.data.sites.filter(site => site.status === 'approved');
      
      // Filtrowanie po kategorii
      if (category) {
        sites = sites.filter(site => site.category === category);
      }
      
      // Filtrowanie po wyszukiwaniu
      if (search) {
        const searchLower = search.toLowerCase();
        sites = sites.filter(site => 
          site.name.toLowerCase().includes(searchLower) ||
          site.description.toLowerCase().includes(searchLower) ||
          site.tags.some(tag => tag.toLowerCase().includes(searchLower))
        );
      }
      
      // Sortowanie
      sites.sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
      
      // Paginacja
      const startIndex = (pageNum - 1) * limitNum;
      const endIndex = startIndex + limitNum;
      const paginatedSites = sites.slice(startIndex, endIndex);
      
      // Pobierz statystyki
      const statsResult = await WebringS3Service.getStats();
      const stats = statsResult.success ? statsResult.stats : {
        totalSites: sites.length,
        lastUpdated: new Date().toISOString(),
        activeUsers: 0,
        dailyVisits: 0,
        categories: [...new Set(sites.map(site => site.category).filter(Boolean))],
        totalViews: sites.reduce((sum, site) => sum + site.views, 0),
        totalClicks: sites.reduce((sum, site) => sum + site.clicks, 0)
      };
      
      const categories = [...new Set(sites.map(site => site.category).filter(Boolean))].sort();

      // Cache control for performance
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300'); // 1 min cache
      
      res.status(200).json({
        success: true,
        sites: paginatedSites,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: sites.length,
          pages: Math.ceil(sites.length / limitNum),
          hasNext: endIndex < sites.length,
          hasPrev: pageNum > 1
        },
        categories,
        stats,
        timestamp: new Date().toISOString(),
        cache: {
          maxAge: 60,
          staleWhileRevalidate: 300
        }
      });

    } catch (error) {
      console.error('Error in webring API:', error);
      
      const errorResponse = {
        success: false,
        error: 'Internal server error',
        timestamp: new Date().toISOString()
      };

      if (process.env.NODE_ENV === 'development') {
        errorResponse.debug = error.message;
      }

      res.status(500).json(errorResponse);
    }
  } else if (req.method === 'POST') {
    // Dodawanie nowej strony do webringu - przekierowanie do dedykowanego API
    try {
      const { name, url, description, category, owner, tags, icon } = req.body;

      // Input validation
      if (!name || !url || !description) {
        return res.status(400).json({
          success: false,
          error: 'Name, URL, and description are required'
        });
      }

      // Validate URL format
      try {
        new URL(url);
      } catch (urlError) {
        return res.status(400).json({
          success: false,
          error: 'Invalid URL format'
        });
      }

      // Validate name length
      if (name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          error: 'Name must be at least 2 characters long'
        });
      }

      // Validate description length
      if (description.trim().length < 10) {
        return res.status(400).json({
          success: false,
          error: 'Description must be at least 10 characters long'
        });
      }

      // Dodaj stronę do webringu w AWS S3
      const addResult = await WebringS3Service.addSite({
        name,
        url,
        description,
        category,
        owner,
        tags,
        icon
      });

      if (!addResult.success) {
        return res.status(400).json({
          success: false,
          error: addResult.error,
          timestamp: new Date().toISOString()
        });
      }

      res.status(201).json({
        success: true,
        site: addResult.site,
        message: 'Site added to webring successfully! Welcome to the retro webring community.',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error adding site to webring:', error);
      
      const errorResponse = {
        success: false,
        error: 'Internal server error',
        timestamp: new Date().toISOString()
      };

      if (process.env.NODE_ENV === 'development') {
        errorResponse.debug = error.message;
      }

      res.status(500).json(errorResponse);
    }
  } else {
    res.status(405).json({
      success: false,
      error: 'Method not allowed',
      timestamp: new Date().toISOString()
    });
  }
}

// Apply rate limiting based on method
export default function rateLimitedHandler(req, res) {
  if (req.method === 'POST') {
    return withRateLimit(handler, postRateLimitOptions)(req, res);
  } else {
    return withRateLimit(handler, rateLimitOptions)(req, res);
  }
}
