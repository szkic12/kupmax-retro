import fs from 'fs';
import path from 'path';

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
    // Pobierz posty z wątku
    try {
      const { threadId, page = 1, limit = 50 } = req.query;
      
      if (!threadId) {
        return res.status(400).json({ 
          success: false, 
          error: 'Thread ID is required' 
        });
      }

      const forumData = readForumData();
      
      // Sprawdź czy wątek istnieje
      const thread = forumData.threads.find(t => t.id === threadId);
      if (!thread) {
        return res.status(404).json({ 
          success: false, 
          error: 'Thread not found' 
        });
      }

      // Pobierz posty dla tego wątku
      let posts = forumData.posts.filter(post => post.threadId === threadId);
      
      // Sortuj po dacie (najstarsze na początku)
      posts.sort((a, b) => new Date(a.date) - new Date(b.date));
      
      // Paginacja
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + parseInt(limit);
      const paginatedPosts = posts.slice(startIndex, endIndex);
      
      // Zwiększ licznik wyświetleń wątku
      thread.views = (thread.views || 0) + 1;
      writeForumData(forumData);

      return res.status(200).json({ 
        success: true, 
        posts: paginatedPosts,
        thread: thread,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: posts.length,
          totalPages: Math.ceil(posts.length / limit)
        }
      });
      
    } catch (error) {
      console.error('Error fetching forum posts:', error);
      return res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  if (req.method === 'POST') {
    // Utwórz nowy post (odpowiedź w wątku)
    try {
      const { threadId, message, author } = req.body;
      
      console.log('Received POST request for new post:', { threadId, message, author });
      
      // Walidacja
      if (!threadId || !message || !author) {
        return res.status(400).json({ 
          success: false, 
          error: 'Thread ID, message, and author are required' 
        });
      }
      
      if (message.length > 5000) {
        return res.status(400).json({ 
          success: false, 
          error: 'Message too long (max 5000 characters)' 
        });
      }

      const forumData = readForumData();
      
      // Sprawdź czy wątek istnieje i nie jest zamknięty
      const thread = forumData.threads.find(t => t.id === threadId);
      if (!thread) {
        return res.status(404).json({ 
          success: false, 
          error: 'Thread not found' 
        });
      }

      if (thread.isLocked) {
        return res.status(400).json({ 
          success: false, 
          error: 'Thread is locked' 
        });
      }

      // Utwórz nowy post
      const newPost = {
        id: `post_${Date.now()}`,
        threadId,
        author: {
          nickname: author.nickname.slice(0, 40),
          avatar: author.avatar || '👤'
        },
        message: message.slice(0, 5000),
        date: new Date().toISOString(),
        isAnswer: false
      };

      // Dodaj post do listy
      forumData.posts.push(newPost);
      
      // Zaktualizuj wątek
      thread.replyCount = (thread.replyCount || 0) + 1;
      thread.lastActivity = new Date().toISOString();
      
      // Zaktualizuj kategorię
      const category = forumData.categories.find(cat => cat.id === thread.categoryId);
      if (category) {
        category.lastActivity = new Date().toISOString();
      }

      // Zapisz dane
      if (!writeForumData(forumData)) {
        return res.status(500).json({ 
          success: false, 
          error: 'Failed to save post' 
        });
      }

      console.log('Post created successfully:', newPost.id);

      return res.status(200).json({
        success: true,
        post: newPost
      });

    } catch (error) {
      console.error('Error creating forum post:', error);
      return res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  res.setHeader('Allow', ['GET', 'POST']);
  return res.status(405).json({ error: 'Method Not Allowed' });
}
