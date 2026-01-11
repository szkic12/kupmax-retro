// Prosty endpoint REST dla fallback polling
let chatMessages = [];
let activeUsers = new Map();

export default function handler(req, res) {
  if (req.method === 'GET') {
    // Zwróć aktualny stan czatu
    return res.status(200).json({
      messages: chatMessages.slice(-50),
      users: Array.from(activeUsers.values()),
      timestamp: Date.now(),
      online: activeUsers.size
    });
  }

  // Aktualizacja danych przez WebSocket (tylko do użytku wewnętrznego)
  if (req.method === 'POST') {
    const { action, data } = req.body;

    switch (action) {
      case 'update_messages':
        chatMessages = data.messages || [];
        break;
      case 'update_users':
        activeUsers = new Map(data.users.map(user => [user.id, user]));
        break;
      case 'add_message':
        if (data.message) {
          chatMessages.push(data.message);
          if (chatMessages.length > 1000) {
            chatMessages = chatMessages.slice(-1000);
          }
        }
        break;
      case 'add_user':
        if (data.user) {
          activeUsers.set(data.user.id, data.user);
        }
        break;
      case 'remove_user':
        if (data.userId) {
          activeUsers.delete(data.userId);
        }
        break;
    }

    return res.status(200).json({ success: true });
  }

  res.status(405).json({ error: 'Metoda nieobsługiwana' });
}
