// Professional Webring Database
// Uses local JSON file for persistence with professional data management

const STORAGE_KEY = 'kupmax-webring-sites';
const SERVER_DB_PATH = './data/webring.json';

// Initialize database
const initializeDatabase = () => {
  if (typeof window !== 'undefined') {
    // Client-side - use localStorage
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      const initialData = {
        sites: [],
        categories: [],
        stats: {
          totalSites: 0,
          lastUpdated: new Date().toISOString(),
          activeUsers: 0,
          dailyVisits: 0
        },
        analytics: {
          clicks: {},
          views: {}
        }
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialData));
      return initialData;
    }
    return JSON.parse(stored);
  } else {
    // Server-side - use JSON file
    try {
      const fs = require('fs');
      const path = require('path');
      const dbPath = path.resolve(SERVER_DB_PATH);
      
      if (fs.existsSync(dbPath)) {
        const fileContent = fs.readFileSync(dbPath, 'utf8');
        return JSON.parse(fileContent);
      } else {
        const initialData = {
          sites: [],
          categories: [],
          stats: {
            totalSites: 0,
            lastUpdated: new Date().toISOString(),
            activeUsers: 0,
            dailyVisits: 0
          },
          analytics: {
            clicks: {},
            views: {}
          }
        };
        // Create directory if it doesn't exist
        const dir = path.dirname(dbPath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(dbPath, JSON.stringify(initialData, null, 2));
        return initialData;
      }
    } catch (error) {
      console.error('Error loading webring database:', error);
      return {
        sites: [],
        categories: [],
        stats: {
          totalSites: 0,
          lastUpdated: new Date().toISOString(),
          activeUsers: 0,
          dailyVisits: 0
        },
        analytics: {
          clicks: {},
          views: {}
        }
      };
    }
  }
};

// Get database
const getDatabase = () => {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : initializeDatabase();
  } else {
    return initializeDatabase();
  }
};

// Save database
const saveDatabase = (data) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } else {
    try {
      const fs = require('fs');
      const path = require('path');
      const dbPath = path.resolve(SERVER_DB_PATH);
      
      // Create directory if it doesn't exist
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('Error saving webring database:', error);
    }
  }
};

// Helper functions
const generateId = () => {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
};

const isValidUrl = (string) => {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
};

// Webring Database operations
export const WebringDatabase = {
  // Add a new site to webring
  addSite: (siteData) => {
    const db = getDatabase();
    
    // Validation
    if (!siteData.name || !siteData.url || !siteData.description) {
      throw new Error('Name, URL, and description are required');
    }
    
    if (!isValidUrl(siteData.url)) {
      throw new Error('Invalid URL format');
    }
    
    // Check if URL already exists
    const existingSite = db.sites.find(site => site.url === siteData.url);
    if (existingSite) {
      throw new Error('Site with this URL already exists in the webring');
    }
    
    const site = {
      id: siteData.id || generateId(),
      name: siteData.name.trim(),
      url: siteData.url.trim(),
      description: siteData.description.trim(),
      category: (siteData.category || 'retro').trim(),
      owner: (siteData.owner || 'Anonymous').trim(),
      tags: Array.isArray(siteData.tags) ? siteData.tags : (siteData.tags || '').split(',').map(tag => tag.trim()).filter(tag => tag),
      addedAt: siteData.addedAt || new Date().toISOString(),
      status: 'approved', // approved, pending, rejected
      views: 0,
      clicks: 0,
      icon: siteData.icon || '🌐'
    };

    db.sites.push(site);
    
    // Update categories
    if (site.category && !db.categories.includes(site.category)) {
      db.categories.push(site.category);
      db.categories.sort();
    }
    
    // Update stats
    db.stats.totalSites = db.sites.length;
    db.stats.lastUpdated = new Date().toISOString();
    db.stats.activeUsers = Math.floor(Math.random() * 1000) + 500; // Mock data
    db.stats.dailyVisits = Math.floor(Math.random() * 5000) + 1000; // Mock data
    
    saveDatabase(db);
    return site;
  },

  // Get all sites with filters
  getSites: (filters = {}) => {
    const db = getDatabase();
    let sites = [...db.sites];

    // Filter by status (only approved sites by default)
    if (filters.status) {
      sites = sites.filter(site => site.status === filters.status);
    } else {
      sites = sites.filter(site => site.status === 'approved');
    }

    // Filter by category
    if (filters.category && filters.category !== '') {
      sites = sites.filter(site => site.category === filters.category);
    }

    // Search
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      sites = sites.filter(site =>
        site.name.toLowerCase().includes(searchLower) ||
        site.description.toLowerCase().includes(searchLower) ||
        site.tags?.some(tag => tag.toLowerCase().includes(searchLower)) ||
        site.owner.toLowerCase().includes(searchLower)
      );
    }

    // Sort
    const sortBy = filters.sortBy || 'addedAt';
    const sortOrder = filters.sortOrder || 'desc';
    
    sites.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

      if (sortBy === 'addedAt') {
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      }

      if (sortOrder === 'asc') {
        return aValue - bValue;
      } else {
        return bValue - aValue;
      }
    });

    return sites;
  },

  // Get site by ID
  getSiteById: (id) => {
    const db = getDatabase();
    return db.sites.find(site => site.id === id);
  },

  // Get site by URL
  getSiteByUrl: (url) => {
    const db = getDatabase();
    return db.sites.find(site => site.url === url);
  },

  // Increment view count
  incrementView: (siteId) => {
    const db = getDatabase();
    const site = db.sites.find(s => s.id === siteId);
    if (site) {
      site.views += 1;
      
      // Track analytics
      const today = new Date().toISOString().split('T')[0];
      if (!db.analytics.views[today]) {
        db.analytics.views[today] = 0;
      }
      db.analytics.views[today] += 1;
      
      saveDatabase(db);
      return site;
    }
    return null;
  },

  // Increment click count
  incrementClick: (siteId) => {
    const db = getDatabase();
    const site = db.sites.find(s => s.id === siteId);
    if (site) {
      site.clicks += 1;
      
      // Track analytics
      const today = new Date().toISOString().split('T')[0];
      if (!db.analytics.clicks[today]) {
        db.analytics.clicks[today] = 0;
      }
      db.analytics.clicks[today] += 1;
      
      saveDatabase(db);
      return site;
    }
    return null;
  },

  // Update site
  updateSite: (siteId, updates) => {
    const db = getDatabase();
    const siteIndex = db.sites.findIndex(s => s.id === siteId);
    if (siteIndex !== -1) {
      db.sites[siteIndex] = { ...db.sites[siteIndex], ...updates };
      
      // Update categories if category changed
      if (updates.category && !db.categories.includes(updates.category)) {
        db.categories.push(updates.category);
        db.categories.sort();
      }
      
      db.stats.lastUpdated = new Date().toISOString();
      saveDatabase(db);
      return db.sites[siteIndex];
    }
    return null;
  },

  // Delete site
  deleteSite: (siteId) => {
    const db = getDatabase();
    const siteIndex = db.sites.findIndex(s => s.id === siteId);
    if (siteIndex !== -1) {
      db.sites.splice(siteIndex, 1);
      
      // Update stats
      db.stats.totalSites = db.sites.length;
      db.stats.lastUpdated = new Date().toISOString();
      
      saveDatabase(db);
      return true;
    }
    return false;
  },

  // Get statistics
  getStats: () => {
    const db = getDatabase();
    const sites = db.sites.filter(site => site.status === 'approved');
    
    return {
      totalSites: sites.length,
      lastUpdated: db.stats.lastUpdated,
      activeUsers: db.stats.activeUsers,
      dailyVisits: db.stats.dailyVisits,
      categories: [...new Set(sites.map(site => site.category).filter(Boolean))],
      totalViews: sites.reduce((sum, site) => sum + site.views, 0),
      totalClicks: sites.reduce((sum, site) => sum + site.clicks, 0),
      recentActivity: db.analytics && db.analytics.clicks ? Object.entries(db.analytics.clicks)
        .sort(([a], [b]) => new Date(b) - new Date(a))
        .slice(0, 30)
        .reduce((acc, [date, count]) => {
          acc[date] = count;
          return acc;
        }, {}) : {}
    };
  },

  // Get paginated sites
  getPaginatedSites: (page = 1, limit = 20, filters = {}) => {
    const sites = WebringDatabase.getSites(filters);
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;

    const paginatedSites = sites.slice(startIndex, endIndex);
    const totalSites = sites.length;
    const totalPages = Math.ceil(totalSites / limitNum);

    return {
      sites: paginatedSites,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalSites,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
      }
    };
  },

  // Get navigation (next/previous site)
  getNavigation: (currentUrl, direction = 'next') => {
    const sites = WebringDatabase.getSites();
    const currentIndex = sites.findIndex(site => site.url === currentUrl);
    
    if (currentIndex === -1) {
      return null; // Current site not in webring
    }
    
    let targetIndex;
    if (direction === 'next') {
      targetIndex = (currentIndex + 1) % sites.length;
    } else if (direction === 'prev') {
      targetIndex = (currentIndex - 1 + sites.length) % sites.length;
    } else if (direction === 'random') {
      // Losowa strona (ale nie aktualna)
      let randomIndex;
      do {
        randomIndex = Math.floor(Math.random() * sites.length);
      } while (randomIndex === currentIndex && sites.length > 1);
      targetIndex = randomIndex;
    } else {
      return null;
    }
    
    return {
      currentSite: sites[currentIndex],
      targetSite: sites[targetIndex],
      direction,
      navigation: {
        currentIndex,
        targetIndex,
        totalSites: sites.length
      }
    };
  },

  // Get all categories
  getCategories: () => {
    const db = getDatabase();
    return db.categories.sort();
  },

  // Import existing data (for migration)
  importData: (data) => {
    const db = getDatabase();
    
    if (data.sites && Array.isArray(data.sites)) {
      db.sites = data.sites.map(site => ({
        ...site,
        status: site.status || 'approved',
        views: site.views || 0,
        clicks: site.clicks || 0,
        icon: site.icon || '🌐'
      }));
    }
    
    if (data.categories && Array.isArray(data.categories)) {
      db.categories = [...new Set([...db.categories, ...data.categories])].sort();
    }
    
    db.stats.totalSites = db.sites.length;
    db.stats.lastUpdated = new Date().toISOString();
    
    saveDatabase(db);
    return db;
  },

  // Force reload from file (for development)
  forceReload: () => {
    if (typeof window === 'undefined') {
      // Clear require cache to force reload
      const fs = require('fs');
      const path = require('path');
      const dbPath = path.resolve(SERVER_DB_PATH);
      
      // Clear cache for this specific file
      delete require.cache[require.resolve(dbPath)];
      
      // Reinitialize database
      return initializeDatabase();
    }
    return getDatabase();
  }
};

export default WebringDatabase;
