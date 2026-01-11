import fs from 'fs';
import path from 'path';
import rateLimiter from '../../../lib/rate-limiter';

// Rate limiting dla admin operations - 10 operacji na minutę
const adminRateLimit = {
  maxRequests: 10,
  windowMs: 60 * 1000, // 1 minuta
  identifier: 'ip'
};

// Prosta funkcja walidacji session token (w produkcji użyj JWT lub bazy danych)
function validateSessionToken(token) {
  // W prawdziwej aplikacji sprawdź token w bazie danych lub użyj JWT
  // Tutaj uproszczona wersja - akceptuje każdy token przez 2 godziny
  // W produkcji użyj: jwt.verify(token, process.env.JWT_SECRET)
  return token && token.length === 64; // Sprawdź czy token ma 64 znaki (32 bajty hex)
}

const forumFilePath = path.join(process.cwd(), 'data', 'forum.json');

/**
 * Helper function to ensure forum JSON file exists
 */
const ensureForumFile = () => {
  const dir = path.dirname(forumFilePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  if (!fs.existsSync(forumFilePath)) {
    // Create default forum structure
    const defaultData = {
      categories: [
        {
          id: "1",
          name: "Pytania o produkty",
          description: "Zadawaj pytania o nasze retro produkty",
          icon: "🛒",
          threadCount: 0,
          lastActivity: null,
          color: "#4CAF50",
          order: 1
        },
        {
          id: "2", 
          name: "Wspomnienia retro",
          description: "Dziel się wspomnieniami z dawnych czasów",
          icon: "📺",
          threadCount: 0,
          lastActivity: null,
          color: "#FF9800",
          order: 2
        },
        {
          id: "3",
          name: "Pomoc techniczna",
          description: "Problemy techniczne i pytania o działanie strony",
          icon: "🔧",
          threadCount: 0,
          lastActivity: null,
          color: "#2196F3",
          order: 3
        },
        {
          id: "4",
          name: "Ogólne dyskusje",
          description: "Rozmowy na różne tematy",
          icon: "💬",
          threadCount: 0,
          lastActivity: null,
          color: "#9C27B0",
          order: 4
        }
      ],
      threads: [],
      posts: []
    };
    
    fs.writeFileSync(forumFilePath, JSON.stringify(defaultData, null, 2));
  }
};

/**
 * Helper function to read forum data from JSON file
 */
const readForumData = () => {
  try {
    ensureForumFile();
    const data = fs.readFileSync(forumFilePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading forum JSON:', error);
    return { categories: [], threads: [], posts: [] };
  }
};

/**
 * Helper function to write forum data to JSON file
 */
const writeForumData = (data) => {
  try {
    ensureForumFile();
    fs.writeFileSync(forumFilePath, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('Error writing to forum JSON:', error);
    return false;
  }
};

export default async function handler(req, res) {
  if (req.method === 'GET') {
    // Pobierz wątki z opcjonalnymi filtrami
    try {
      const { categoryId, page = 1, limit = 20, sort = 'latest' } = req.query;
      const forumData = readForumData();
      
      let threads = [...forumData.threads];
      
      // Filtruj po kategorii jeśli podana
      if (categoryId) {
        threads = threads.filter(thread => thread.categoryId === categoryId);
      }
      
      // Sortowanie
      switch (sort) {
        case 'latest':
          threads.sort((a, b) => new Date(b.lastActivity || b.date) - new Date(a.lastActivity || a.date));
          break;
        case 'popular':
          threads.sort((a, b) => (b.replyCount || 0) - (a.replyCount || 0));
          break;
        case 'views':
          threads.sort((a, b) => (b.views || 0) - (a.views || 0));
          break;
        default:
          threads.sort((a, b) => new Date(b.date) - new Date(a.date));
      }
      
      // Paginacja
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + parseInt(limit);
      const paginatedThreads = threads.slice(startIndex, endIndex);
      
      return res.status(200).json({ 
        success: true, 
        threads: paginatedThreads,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: threads.length,
          totalPages: Math.ceil(threads.length / limit)
        }
      });
      
    } catch (error) {
      console.error('Error fetching forum threads:', error);
      return res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  if (req.method === 'POST') {
    // Utwórz nowy wątek
    try {
      const { categoryId, title, message, author } = req.body;
      
      console.log('Received POST request for new thread:', { categoryId, title, message, author });
      
      // Walidacja
      if (!categoryId || !title || !message || !author) {
        return res.status(400).json({ 
          success: false, 
          error: 'Category ID, title, message, and author are required' 
        });
      }

      if (title.length > 100) {
        return res.status(400).json({ 
          success: false, 
          error: 'Title too long (max 100 characters)' 
        });
      }
      
      if (message.length > 5000) {
        return res.status(400).json({ 
          success: false, 
          error: 'Message too long (max 5000 characters)' 
        });
      }

      const forumData = readForumData();
      
      // Sprawdź czy kategoria istnieje
      const category = forumData.categories.find(cat => cat.id === categoryId);
      if (!category) {
        return res.status(400).json({ 
          success: false, 
          error: 'Category not found' 
        });
      }

      // Utwórz nowy wątek
      const newThread = {
        id: `thread_${Date.now()}`,
        categoryId,
        title: title.slice(0, 100),
        author: {
          nickname: author.nickname.slice(0, 40),
          avatar: author.avatar || '👤'
        },
        message: message.slice(0, 5000),
        date: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
        replyCount: 0,
        views: 0,
        isSticky: false,
        isLocked: false,
        tags: []
      };

      // Dodaj wątek do listy
      forumData.threads.unshift(newThread);
      
      // Zaktualizuj licznik wątków w kategorii
      category.threadCount = (category.threadCount || 0) + 1;
      category.lastActivity = new Date().toISOString();

      // Zapisz dane
      if (!writeForumData(forumData)) {
        return res.status(500).json({ 
          success: false, 
          error: 'Failed to save thread' 
        });
      }

      console.log('Thread created successfully:', newThread.id);

      return res.status(200).json({
        success: true,
        thread: newThread
      });

    } catch (error) {
      console.error('Error creating forum thread:', error);
      return res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  if (req.method === 'DELETE') {
    // Usuń wątek - wymaga autoryzacji administratora
    try {
      // Rate limiting dla admin operations
      const clientIP = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
      const rateLimitInfo = rateLimiter.isAllowed(`ADMIN_DELETE_${clientIP}`, adminRateLimit.maxRequests, adminRateLimit.windowMs);
      
      if (!rateLimitInfo.allowed) {
        res.setHeader('X-RateLimit-Limit', adminRateLimit.maxRequests);
        res.setHeader('X-RateLimit-Remaining', rateLimitInfo.remaining);
        res.setHeader('X-RateLimit-Reset', Math.ceil(rateLimitInfo.resetTime / 1000));
        
        return res.status(429).json({
          success: false,
          error: 'Too many delete operations',
          message: `Rate limit exceeded. Please try again in ${Math.ceil((rateLimitInfo.resetTime - Date.now()) / 1000)} seconds.`
        });
      }

      const { threadId } = req.query;
      const sessionToken = req.headers['authorization']?.replace('Bearer ', '');

      if (!threadId) {
        return res.status(400).json({
          success: false,
          error: 'Thread ID is required'
        });
      }

      // Sprawdź autoryzację administratora
      if (!sessionToken) {
        return res.status(401).json({
          success: false,
          error: 'Session token required to delete threads'
        });
      }

      // W prawdziwej aplikacji sprawdź session token w bazie danych
      // Tutaj uproszczona wersja - w produkcji użyj JWT lub bazy danych
      const isValidSession = validateSessionToken(sessionToken);
      if (!isValidSession) {
        return res.status(401).json({
          success: false,
          error: 'Invalid or expired session token'
        });
      }

      const forumData = readForumData();

      // Znajdź wątek
      const threadIndex = forumData.threads.findIndex(t => t.id === threadId);
      if (threadIndex === -1) {
        return res.status(404).json({
          success: false,
          error: 'Thread not found'
        });
      }

      const thread = forumData.threads[threadIndex];

      // Usuń wątek
      forumData.threads.splice(threadIndex, 1);

      // Usuń wszystkie posty związane z tym wątkiem
      forumData.posts = forumData.posts.filter(p => p.threadId !== threadId);

      // Zaktualizuj licznik w kategorii
      const category = forumData.categories.find(cat => cat.id === thread.categoryId);
      if (category) {
        category.threadCount = Math.max(0, (category.threadCount || 1) - 1);
      }

      // Zapisz dane
      if (!writeForumData(forumData)) {
        return res.status(500).json({
          success: false,
          error: 'Failed to delete thread'
        });
      }

      console.log('Thread deleted successfully:', threadId);

      return res.status(200).json({
        success: true,
        message: 'Thread deleted successfully'
      });

    } catch (error) {
      console.error('Error deleting thread:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  res.setHeader('Allow', ['GET', 'POST', 'DELETE']);
  return res.status(405).json({ error: 'Method Not Allowed' });
}
