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

export default async function handler(req, res) {
  if (req.method === 'GET') {
    try {
      const forumData = readForumData();
      
      // Sort categories by order
      const sortedCategories = forumData.categories.sort((a, b) => a.order - b.order);
      
      return res.status(200).json({ 
        success: true, 
        categories: sortedCategories
      });
      
    } catch (error) {
      console.error('Error fetching forum categories:', error);
      return res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  res.setHeader('Allow', ['GET']);
  return res.status(405).json({ error: 'Method Not Allowed' });
}
