// Prosty chatroom z użyciem tylko REST API - bez WebSocket
let chatMessages = [];
let activeUsers = new Map();

export default function handler(req, res) {
  if (req.method === 'GET') {
    // Pobierz aktualny stan czatu
    return res.status(200).json({
      messages: chatMessages.slice(-50),
      users: Array.from(activeUsers.values()),
      timestamp: Date.now(),
      online: activeUsers.size
    });
  }

  if (req.method === 'POST') {
    const { action, data } = req.body;

    switch (action) {
      case 'join':
        // Dołącz do czatu
        const user = data.user;
        
        activeUsers.set(user.id, user);
        
        // Dodaj wiadomość systemową
        const joinMessage = {
          id: Date.now().toString(),
          userId: 'system',
          nickname: 'System',
          avatar: '💻',
          message: `${user.nickname} dołączył do czatu`,
          timestamp: new Date().toISOString(),
          type: 'system'
        };
        
        chatMessages.push(joinMessage);
        
        return res.status(200).json({ 
          success: true, 
          messages: chatMessages.slice(-50),
          users: Array.from(activeUsers.values())
        });

      case 'send':
        // Wyślij wiadomość
        const message = {
          id: Date.now().toString(),
          userId: data.userId,
          nickname: data.nickname,
          avatar: data.avatar,
          message: data.message,
          timestamp: new Date().toISOString(),
          type: 'message'
        };
        
        chatMessages.push(message);
        
        // Ogranicz do 1000 wiadomości
        if (chatMessages.length > 1000) {
          chatMessages = chatMessages.slice(-1000);
        }
        
        return res.status(200).json({ success: true, message });

      case 'leave':
        // Opuść czat
        const leavingUser = activeUsers.get(data.userId);
        if (leavingUser) {
          activeUsers.delete(data.userId);
          
          const leaveMessage = {
            id: Date.now().toString(),
            userId: 'system',
            nickname: 'System',
            avatar: '💻',
            message: `${leavingUser.nickname} opuścił czat`,
            timestamp: new Date().toISOString(),
            type: 'system'
          };
          
          chatMessages.push(leaveMessage);
        }
        
        return res.status(200).json({ 
          success: true,
          messages: chatMessages.slice(-50),
          users: Array.from(activeUsers.values())
        });

      case 'command':
        // Obsługa komend
        const command = data.command.toLowerCase();
        let newMessages = [];

        switch (command) {
          case '/help':
            newMessages.push({
              id: Date.now().toString(),
              userId: 'system',
              nickname: 'System',
              avatar: '💻',
              message: 'Dostępne komendy: /help, /users, /clear, /me [akcja]',
              timestamp: new Date().toISOString(),
              type: 'system'
            });
            break;

          case '/users':
            newMessages.push({
              id: Date.now().toString(),
              userId: 'system',
              nickname: 'System',
              avatar: '💻',
              message: `Online: ${activeUsers.size} użytkowników`,
              timestamp: new Date().toISOString(),
              type: 'system'
            });
            break;

          case '/clear':
            // Wyczyść wszystkie wiadomości globalnie
            chatMessages = [];
            return res.status(200).json({ 
              success: true, 
              newMessages: [{
                id: Date.now().toString(),
                userId: 'system',
                nickname: 'System',
                avatar: '💻',
                message: 'Czat został wyczyszczony',
                timestamp: new Date().toISOString(),
                type: 'system'
              }]
            });

          default:
            if (command.startsWith('/me ')) {
              const action = command.substring(4);
              const user = activeUsers.get(data.userId);
              if (user) {
                const actionMessage = {
                  id: Date.now().toString(),
                  userId: data.userId,
                  nickname: user.nickname,
                  avatar: user.avatar,
                  message: `${user.nickname} ${action}`,
                  timestamp: new Date().toISOString(),
                  type: 'action'
                };
                
                chatMessages.push(actionMessage);
                newMessages.push(actionMessage);
              }
            }
            break;
        }

        return res.status(200).json({ success: true, newMessages });

      default:
        return res.status(400).json({ error: 'Nieznana akcja' });
    }
  }

  res.status(405).json({ error: 'Metoda nieobsługiwana' });
}
