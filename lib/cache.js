import fs from 'fs';
import path from 'path';

const CACHE_DIR = path.join(process.cwd(), 'data', 'cache');
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 godziny

// Upewnij się, że katalog cache istnieje
const ensureCacheDir = () => {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
};

// Zapisz dane do cache
export const saveToCache = (key, data) => {
  try {
    ensureCacheDir();
    const cacheFile = path.join(CACHE_DIR, `${key}.json`);
    const cacheData = {
      data,
      timestamp: Date.now(),
      ttl: CACHE_TTL
    };
    fs.writeFileSync(cacheFile, JSON.stringify(cacheData, null, 2));
    console.log(`✅ Cache saved: ${key}`);
    return true;
  } catch (error) {
    console.error(`❌ Error saving cache ${key}:`, error);
    return false;
  }
};

// Odczytaj dane z cache
export const readFromCache = (key) => {
  try {
    ensureCacheDir();
    const cacheFile = path.join(CACHE_DIR, `${key}.json`);
    
    if (!fs.existsSync(cacheFile)) {
      return null;
    }

    const cacheData = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    
    // Sprawdź czy cache nie wygasł
    if (Date.now() - cacheData.timestamp > cacheData.ttl) {
      console.log(`⚠️ Cache expired: ${key}`);
      return null;
    }

    console.log(`✅ Cache loaded: ${key}`);
    return cacheData.data;
  } catch (error) {
    console.error(`❌ Error reading cache ${key}:`, error);
    return null;
  }
};

// Sprawdź czy cache jest aktualny
export const isCacheValid = (key) => {
  try {
    ensureCacheDir();
    const cacheFile = path.join(CACHE_DIR, `${key}.json`);
    
    if (!fs.existsSync(cacheFile)) {
      return false;
    }

    const cacheData = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    return Date.now() - cacheData.timestamp <= cacheData.ttl;
  } catch (error) {
    return false;
  }
};

// Usuń cache
export const clearCache = (key = null) => {
  try {
    ensureCacheDir();
    
    if (key) {
      const cacheFile = path.join(CACHE_DIR, `${key}.json`);
      if (fs.existsSync(cacheFile)) {
        fs.unlinkSync(cacheFile);
        console.log(`🗑️ Cache cleared: ${key}`);
      }
    } else {
      // Usuń wszystkie cache
      const files = fs.readdirSync(CACHE_DIR);
      files.forEach(file => {
        if (file.endsWith('.json')) {
          fs.unlinkSync(path.join(CACHE_DIR, file));
        }
      });
      console.log('🗑️ All cache cleared');
    }
    return true;
  } catch (error) {
    console.error('❌ Error clearing cache:', error);
    return false;
  }
};

// Pobierz listę wszystkich kluczy cache
export const getCacheKeys = () => {
  try {
    ensureCacheDir();
    const files = fs.readdirSync(CACHE_DIR);
    return files
      .filter(file => file.endsWith('.json'))
      .map(file => file.replace('.json', ''));
  } catch (error) {
    console.error('❌ Error getting cache keys:', error);
    return [];
  }
};

// Cache keys
export const CACHE_KEYS = {
  PRODUCTS: 'products',
  POSTS: 'posts',
  CATEGORIES: 'categories',
  PAGES: 'pages'
};
