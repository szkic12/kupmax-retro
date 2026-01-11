import { Server } from 'socket.io';

// Przechowywanie aktywnych użytkowników i wiadomości
const activeUsers = new Map();
const chatMessages = [];

// Konfiguracja Socket.io dla Next.js
const SocketHandler = (req, res) => {
  if (res.socket.server.io) {
    console.log('Socket.io już zainicjalizowany');
    res.end();
    return;
  }

  console.log('Inicjalizacja Socket.io...');
  
  // Poprawna konfiguracja dla Next.js
  const io = new Server(res.socket.server, {
    path: '/api/socket',
    addTrailingSlash: false,
  });

  res.socket.server.io = io;

  io.on('connection', (socket) => {
    console.log('Użytkownik połączony:', socket.id);

    // Rejestracja użytkownika
    socket.on('user_join', (userData) => {
      const user = {
        id: socket.id,
        nickname: userData.nickname || `Użytkownik_${socket.id.substring(0, 6)}`,
        avatar: userData.avatar || '👤',
        joinTime: new Date().toISOString(),
        status: 'online'
      };

      activeUsers.set(socket.id, user);
      
      // Powiadom wszystkich o nowym użytkowniku
      socket.broadcast.emit('user_joined', user);
      
      // Wyślij aktualną listę użytkowników i historię czatu
      socket.emit('users_list', Array.from(activeUsers.values()));
      socket.emit('chat_history', chatMessages.slice(-50));
      
      console.log(`Użytkownik ${user.nickname} dołączył do czatu`);
    });

    // Odbieranie wiadomości czatu
    socket.on('send_message', (messageData) => {
      const user = activeUsers.get(socket.id);
      if (!user) return;

      const message = {
        id: Date.now().toString(),
        userId: socket.id,
        nickname: user.nickname,
        avatar: user.avatar,
        message: messageData.message,
        timestamp: new Date().toISOString(),
        type: 'message'
      };

      // Dodaj do historii (ogranicz do 1000 wiadomości)
      chatMessages.push(message);
      if (chatMessages.length > 1000) {
        chatMessages.shift();
      }

      // Rozgłoś wiadomość do wszystkich użytkowników
      io.emit('new_message', message);
      console.log(`Wiadomość od ${user.nickname}: ${messageData.message}`);
    });

    // Komendy czatu
    socket.on('chat_command', (commandData) => {
      const user = activeUsers.get(socket.id);
      if (!user) return;

      const command = commandData.command.toLowerCase();
      
      switch (command) {
        case '/help':
          const helpMessage = {
            id: Date.now().toString(),
            userId: 'system',
            nickname: 'System',
            avatar: '💻',
            message: 'Dostępne komendy: /help, /users, /clear, /me [akcja]',
            timestamp: new Date().toISOString(),
            type: 'system'
          };
          socket.emit('new_message', helpMessage);
          break;

        case '/users':
          const usersCount = activeUsers.size;
          const usersMessage = {
            id: Date.now().toString(),
            userId: 'system',
            nickname: 'System',
            avatar: '💻',
            message: `Online: ${usersCount} użytkowników`,
            timestamp: new Date().toISOString(),
            type: 'system'
          };
          socket.emit('new_message', usersMessage);
          break;

        case '/clear':
          socket.emit('clear_chat');
          break;

        default:
          if (command.startsWith('/me ')) {
            const action = command.substring(4);
            const actionMessage = {
              id: Date.now().toString(),
              userId: socket.id,
              nickname: user.nickname,
              avatar: user.avatar,
              message: `${user.nickname} ${action}`,
              timestamp: new Date().toISOString(),
              type: 'action'
            };
            io.emit('new_message', actionMessage);
          }
          break;
      }
    });

    // Obsługa rozłączenia użytkownika
    socket.on('disconnect', () => {
      const user = activeUsers.get(socket.id);
      if (user) {
        activeUsers.delete(socket.id);
        
        socket.broadcast.emit('user_left', {
          id: socket.id,
          nickname: user.nickname,
          timestamp: new Date().toISOString()
        });
        
        console.log(`Użytkownik ${user.nickname} opuścił czat`);
      }
    });

    // Ping/pong dla utrzymania połączenia
    socket.on('ping', () => {
      socket.emit('pong');
    });
  });

  console.log('Socket.io zainicjalizowany');
  res.end();
};

export default SocketHandler;
