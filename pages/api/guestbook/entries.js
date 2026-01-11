import axios from 'axios';
import fs from 'fs';
import path from 'path';

// Ścieżka do pliku JSON z wpisami guestbooka
const guestbookFilePath = path.join(process.cwd(), 'data', 'guestbook.json');

/**
 * Helper function to ensure guestbook JSON file exists
 */
const ensureGuestbookFile = () => {
  const dir = path.dirname(guestbookFilePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  if (!fs.existsSync(guestbookFilePath)) {
    fs.writeFileSync(guestbookFilePath, JSON.stringify({ entries: [] }, null, 2));
  }
};

/**
 * Helper function to read guestbook entries from JSON file
 */
const readGuestbookEntries = () => {
  try {
    ensureGuestbookFile();
    const data = fs.readFileSync(guestbookFilePath, 'utf8');
    return JSON.parse(data).entries || [];
  } catch (error) {
    console.error('Error reading guestbook JSON:', error);
    return [];
  }
};

/**
 * Helper function to write guestbook entry to JSON file
 */
const writeGuestbookEntry = (entry) => {
  try {
    ensureGuestbookFile();
    const currentData = JSON.parse(fs.readFileSync(guestbookFilePath, 'utf8'));
    const entries = currentData.entries || [];
    
    const newEntry = {
      id: Date.now().toString(),
      nickname: entry.nickname,
      message: entry.message,
      email: entry.email || null,
      productRef: entry.productRef || null,
      date: new Date().toISOString(),
      status: 'published' // Zmienione z 'pending' na 'published'
    };
    
    entries.unshift(newEntry); // Dodaj na początek
    currentData.entries = entries.slice(0, 100); // Ogranicz do 100 wpisów
    
    fs.writeFileSync(guestbookFilePath, JSON.stringify(currentData, null, 2));
    return newEntry;
  } catch (error) {
    console.error('Error writing to guestbook JSON:', error);
    return null;
  }
};

export default async function handler(req, res) {
  if (req.method === 'GET') {
    // Pobierz wpisy z guestbooka
    try {
      // Używamy tylko wpisów z pliku JSON - WordPress nie jest potrzebny
      const jsonEntries = readGuestbookEntries().filter(entry => entry.status === 'published');
      
      // Posortuj po dacie (najnowsze na górze)
      const sortedEntries = jsonEntries.sort((a, b) => new Date(b.date) - new Date(a.date));
      
      return res.status(200).json({ 
        success: true, 
        entries: sortedEntries.slice(0, 20) // Ogranicz do 20 wpisów
      });
      
    } catch (error) {
      console.error('Error fetching guestbook entries:', error);
      
      // Fallback: pusta lista
      return res.status(200).json({ 
        success: true, 
        entries: [],
        note: 'fallback_empty'
      });
    }
  }

  if (req.method === 'POST') {
    // Dodaj nowy wpis do guestbooka
    try {
      const { nickname, message, email, productRef } = req.body;
      
      console.log('Received POST request:', { nickname, message, email, productRef });
      
      if (!nickname || !message) {
        return res.status(400).json({ 
          success: false, 
          error: 'Nickname and message are required' 
        });
      }

      // Walidacja długości
      if (nickname.length > 40) {
        return res.status(400).json({ 
          success: false, 
          error: 'Nickname too long (max 40 characters)' 
        });
      }
      
      if (message.length > 280) {
        return res.status(400).json({ 
          success: false, 
          error: 'Message too long (max 280 characters)' 
        });
      }

      // Zawsze zapisz do pliku JSON (WordPress nie jest potrzebny)
      const jsonEntry = writeGuestbookEntry({
        nickname: nickname.slice(0, 40), // Usunięto strip HTML, zachowaj polskie znaki
        message: message.slice(0, 280), // Usunięto strip HTML, zachowaj polskie znaki
        email: email || null,
        productRef: productRef || null
      });

      console.log('Entry saved to JSON:', jsonEntry);

      return res.status(200).json({
        success: true,
        entry: jsonEntry,
        note: 'saved_to_json'
      });

    } catch (error) {
      console.error('Error creating guestbook entry:', error);
      return res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }

  res.setHeader('Allow', ['GET', 'POST']);
  return res.status(405).json({ error: 'Method Not Allowed' });
}
